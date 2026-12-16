import { useState } from 'react';
import {
  CheckIcon,
  CopyIcon,
  DatabaseZapIcon,
  GlobeIcon,
  KeyRoundIcon,
  LogInIcon,
  ShieldCheckIcon,
  UsersIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import { setRecentSeedAdminCredentials, setSession } from '@/store/authSlice';
import {
  extractProblemDetail,
  useLoginMutation,
  useSeedDemoDataMutation,
} from '@/store/claimsApi';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import type { SeedDemoResponse } from '@/types/claims';

interface BootstrapWelcomeScreenProps {
  onProceedToManualLogin: () => void;
}

export function BootstrapWelcomeScreen({ onProceedToManualLogin }: BootstrapWelcomeScreenProps) {
  const dispatch = useAppDispatch();
  const recentAdminCreds = useAppSelector((state) => state.auth.recentSeedAdminCredentials);
  const [seedResult, setSeedResult] = useState<SeedDemoResponse | null>(null);
  const [copied, setCopied] = useState(false);

  const [seedDemoData, { isLoading: isSeeding }] = useSeedDemoDataMutation();
  const [login, { isLoading: isLoggingIn }] = useLoginMutation();

  const issuedAdmin = seedResult?.adminCredentials ?? recentAdminCreds;

  const handleSeed = async () => {
    try {
      const res = await seedDemoData().unwrap();
      setSeedResult(res);
      dispatch(setRecentSeedAdminCredentials(res.adminCredentials));
      toast.success(`Seeded ${res.seededClaimCount} claims, 1 Admin, and ${res.adjusterCount} Adjusters`);
    } catch (err) {
      const problem = extractProblemDetail(err);
      toast.error(problem?.detail ?? 'Failed to initialize demo data');
    }
  };

  const handleCopy = async () => {
    if (!issuedAdmin) return;
    const text = [
      'ProtectYou Claims Workbench — Admin Credentials',
      `Username: ${issuedAdmin.username}`,
      `Email: ${issuedAdmin.email}`,
      `Password: ${issuedAdmin.temporaryPassword}`,
    ].join('\n');
    await navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success('Admin credentials copied to clipboard');
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleDirectAdminLogin = async () => {
    if (!issuedAdmin) return;
    try {
      const auth = await login({
        usernameOrEmail: issuedAdmin.username,
        password: issuedAdmin.temporaryPassword,
      }).unwrap();
      dispatch(setSession(auth));
      toast.success(`Signed in as ${auth.user.fullName}`);
    } catch (err) {
      const problem = extractProblemDetail(err);
      toast.error(problem?.detail ?? 'Login failed');
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="bg-sidebar text-sidebar-foreground border-b border-sidebar-border px-6 py-3">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex size-8 items-center justify-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
              <ShieldCheckIcon className="size-4" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold tracking-tight">ProtectYou Insurance</span>
              <Badge variant="secondary" className="text-[11px]">
                Claims Workbench
              </Badge>
            </div>
          </div>
          <Badge variant="outline" className="border-sidebar-border text-sidebar-foreground/80 font-mono text-[11px]">
            Fresh Database · Empty State
          </Badge>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center p-6">
        {!issuedAdmin ? (
          <Card className="w-full">
            <CardHeader className="gap-2">
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="font-mono">
                  First-Run Setup
                </Badge>
              </div>
              <CardTitle className="text-2xl">
                Welcome to the ProtectYou Claims Workbench
              </CardTitle>
              <CardDescription className="text-sm leading-relaxed">
                This environment is initialized with an empty PostgreSQL 19 schema and zero pre-loaded claims or user accounts. Load the initial demo dataset to create the Admin account, two regional Claims Adjusters (Sarah Chen &amp; Marcus Vance), and 14 realistic Motor &amp; Property claims across six markets.
              </CardDescription>
            </CardHeader>

            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="flex flex-col gap-1.5 rounded-lg border bg-muted/30 p-3.5">
                <GlobeIcon className="size-4 text-primary" />
                <div className="text-sm font-medium">6 International Markets</div>
                <p className="text-xs text-muted-foreground">
                  UK, US, DE, SG, AU, and JP policies, repairers, currencies, and SLA targets.
                </p>
              </div>
              <div className="flex flex-col gap-1.5 rounded-lg border bg-muted/30 p-3.5">
                <UsersIcon className="size-4 text-primary" />
                <div className="text-sm font-medium">Role-Based Access</div>
                <p className="text-xs text-muted-foreground">
                  Spring Security JWT with Admin oversight and isolated Adjuster caseloads.
                </p>
              </div>
              <div className="flex flex-col gap-1.5 rounded-lg border bg-muted/30 p-3.5">
                <DatabaseZapIcon className="size-4 text-primary" />
                <div className="text-sm font-medium">Transactional SQL Seed</div>
                <p className="text-xs text-muted-foreground">
                  Loads demo SQL atomically and issues one-time BCrypt-backed credentials.
                </p>
              </div>
            </CardContent>

            <CardFooter className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-muted-foreground">
                No data is visible until demo initialization is triggered.
              </span>
              <Button size="lg" onClick={() => void handleSeed()} disabled={isSeeding}>
                {isSeeding ? (
                  <Spinner data-icon="inline-start" />
                ) : (
                  <DatabaseZapIcon data-icon="inline-start" />
                )}
                Load Initial Demo Data
              </Button>
            </CardFooter>
          </Card>
        ) : (
          <Card className="w-full">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-800">
                  Demo Data Initialized
                </Badge>
              </div>
              <CardTitle className="text-xl">Admin Credentials Issued</CardTitle>
              <CardDescription>
                Loaded {seedResult?.seededClaimCount ?? 14} claims, 1 Admin account, and {seedResult?.adjusterCount ?? 2} Adjuster accounts. Save these one-time Admin credentials or sign in immediately below.
              </CardDescription>
            </CardHeader>

            <CardContent className="flex flex-col gap-4">
              <Alert>
                <KeyRoundIcon />
                <AlertTitle>One-Time Credential Notice</AlertTitle>
                <AlertDescription>
                  Passwords are BCrypt-hashed in PostgreSQL. Once logged in as Admin, you can view both adjusters, switch directly into an adjuster&apos;s session, or issue fresh reviewer credentials.
                </AlertDescription>
              </Alert>

              <div className="grid grid-cols-1 gap-3 rounded-lg border bg-muted/30 p-4 sm:grid-cols-3">
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs text-muted-foreground">Username</span>
                  <span className="font-mono text-sm font-semibold">
                    {issuedAdmin.username}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs text-muted-foreground">Email</span>
                  <span className="font-mono text-sm font-semibold">
                    {issuedAdmin.email}
                  </span>
                </div>
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs text-muted-foreground">Temporary Password</span>
                  <span className="font-mono text-sm font-semibold text-primary">
                    {issuedAdmin.temporaryPassword}
                  </span>
                </div>
              </div>
            </CardContent>

            <CardFooter className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => void handleCopy()}>
                  {copied ? <CheckIcon data-icon="inline-start" /> : <CopyIcon data-icon="inline-start" />}
                  {copied ? 'Copied' : 'Copy Credentials'}
                </Button>
                <Button variant="ghost" size="sm" onClick={onProceedToManualLogin}>
                  Enter Credentials Manually
                </Button>
              </div>

              <Button onClick={() => void handleDirectAdminLogin()} disabled={isLoggingIn}>
                {isLoggingIn ? (
                  <Spinner data-icon="inline-start" />
                ) : (
                  <LogInIcon data-icon="inline-start" />
                )}
                Log In as Admin
              </Button>
            </CardFooter>
          </Card>
        )}
      </main>
    </div>
  );
}
