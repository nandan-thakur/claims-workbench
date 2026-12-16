import { useRef, useState, type DragEvent } from 'react';
import {
  DownloadIcon,
  FileTextIcon,
  ShieldAlertIcon,
  ShieldCheckIcon,
  Trash2Icon,
  UploadCloudIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import {
  extractProblemDetail,
  useDeleteDocumentMutation,
  useUploadDocumentMutation,
} from '@/store/claimsApi';
import { useAppSelector } from '@/store/hooks';
import type { ClaimDocumentDto, DocumentCategory } from '@/types/claims';
import { formatBytes, formatDateTime } from '@/utils/formatters';

interface DocumentsTabProps {
  claimId: number;
  documents: ClaimDocumentDto[];
  actorName: string;
}

const CATEGORIES: { value: DocumentCategory; label: string }[] = [
  { value: 'ESTIMATE', label: 'Repair Estimate' },
  { value: 'PHOTO_EVIDENCE', label: 'Photo Evidence' },
  { value: 'POLICE_REPORT', label: 'Police / Incident Report' },
  { value: 'INVOICE', label: 'Invoice' },
  { value: 'POLICY_SCHEDULE', label: 'Policy Schedule' },
  { value: 'OTHER', label: 'Other Document' },
];

export function DocumentsTab({ claimId, documents, actorName }: DocumentsTabProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [category, setCategory] = useState<DocumentCategory>('ESTIMATE');
  const [isDragging, setIsDragging] = useState(false);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);
  const accessToken = useAppSelector((state) => state.auth.accessToken);

  const [uploadDocument, { isLoading: isUploading }] = useUploadDocumentMutation();
  const [deleteDocument, { isLoading: isDeleting }] = useDeleteDocumentMutation();

  const handleDownload = async (doc: ClaimDocumentDto) => {
    setDownloadingId(doc.id);
    try {
      const response = await fetch(`/api/v1/claims/${claimId}/documents/${doc.id}/download`, {
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = doc.fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
    } catch {
      toast.error(`Failed to download '${doc.fileName}'`);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      await uploadDocument({
        claimId,
        file,
        category,
        uploadedBy: actorName,
      }).unwrap();
      toast.success(`Uploaded '${file.name}' — AV scan in progress`);
    } catch (err) {
      const problem = extractProblemDetail(err);
      toast.error(problem?.detail ?? 'Document upload failed');
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    void handleFile(file);
  };

  const handleDelete = async (documentId: number, fileName: string) => {
    try {
      await deleteDocument({ claimId, documentId, actor: actorName }).unwrap();
      toast.success(`Deleted '${fileName}'`);
    } catch (err) {
      const problem = extractProblemDetail(err);
      toast.error(problem?.detail ?? 'Failed to delete document');
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Attach Evidence &amp; Claim Documents</CardTitle>
          <CardDescription>
            Accepted: PDF, JPG, PNG, WEBP, TXT, CSV, XLSX (max 10 MB). Include &ldquo;eicar&rdquo; in filename to test async quarantine.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <Select
              value={category}
              onValueChange={(val) => {
                if (val) setCategory(val as DocumentCategory);
              }}
            >
              <SelectTrigger aria-label="Document category" className="w-[210px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c.value} value={c.value}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>

            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept=".pdf,.jpg,.jpeg,.png,.webp,.txt,.csv,.xlsx"
              onChange={(e) => {
                const file = e.target.files?.[0];
                void handleFile(file);
                e.target.value = '';
              }}
            />

            <Button
              type="button"
              variant="outline"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {isUploading ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <UploadCloudIcon data-icon="inline-start" />
              )}
              Select File
            </Button>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className={cn(
              'flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border-2 border-dashed p-6 text-center transition-colors',
              isDragging ? 'border-primary bg-accent/60' : 'border-border hover:bg-muted/40',
            )}
          >
            <UploadCloudIcon className="size-6 text-muted-foreground" />
            <p className="text-sm font-medium">Drag and drop a file here, or click to browse</p>
            <p className="text-xs text-muted-foreground">
              Uploads return HTTP 202 immediately while background AV scanning completes.
            </p>
          </div>
        </CardContent>
      </Card>

      {documents.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FileTextIcon />
            </EmptyMedia>
            <EmptyTitle>No documents attached</EmptyTitle>
            <EmptyDescription>Upload estimates, invoices, or photos above.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex flex-col gap-2.5">
          {documents.map((doc) => (
            <Card key={doc.id} size="sm">
              <CardContent className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                <div className="flex min-w-0 items-center gap-3">
                  <FileTextIcon className="size-5 shrink-0 text-primary" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{doc.fileName}</div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>{doc.category}</span>
                      <span className="font-mono">{formatBytes(doc.fileSizeBytes)}</span>
                      <span>by {doc.uploadedBy}</span>
                      <span>{formatDateTime(doc.uploadedAt)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {doc.scanStatus === 'SCANNING' && (
                    <Badge variant="secondary" className="gap-1">
                      <Spinner />
                      SCANNING
                    </Badge>
                  )}
                  {doc.scanStatus === 'VERIFIED' && (
                    <Badge variant="outline" className="gap-1 border-emerald-200 bg-emerald-50 text-emerald-800">
                      <ShieldCheckIcon />
                      VERIFIED
                    </Badge>
                  )}
                  {doc.scanStatus === 'QUARANTINED' && (
                    <Badge variant="destructive" className="gap-1">
                      <ShieldAlertIcon />
                      QUARANTINED
                    </Badge>
                  )}

                  {doc.scanStatus !== 'QUARANTINED' && (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={downloadingId === doc.id}
                      onClick={() => void handleDownload(doc)}
                    >
                      {downloadingId === doc.id ? (
                        <Spinner data-icon="inline-start" />
                      ) : (
                        <DownloadIcon data-icon="inline-start" />
                      )}
                      Download
                    </Button>
                  )}

                  <AlertDialog>
                    <AlertDialogTrigger
                      render={
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Delete ${doc.fileName}`}
                          disabled={isDeleting}
                        />
                      }
                    >
                      <Trash2Icon className="text-destructive" />
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete document?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will remove &ldquo;{doc.fileName}&rdquo; and append a deletion audit entry.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                          variant="destructive"
                          onClick={() => void handleDelete(doc.id, doc.fileName)}
                        >
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
