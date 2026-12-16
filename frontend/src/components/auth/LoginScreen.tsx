import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRoundIcon, LogInIcon, ShieldCheckIcon } from 'lucide-react';
import { useForm } from 'react-hook-form';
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
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { loginSchema, type LoginFormValues } from '@/schemas/authSchemas';
import { setSession } from '@/store/authSlice';
import { extractProblemDetail, useLoginMutation } from '@/store/claimsApi';
import { useAppDispatch, useAppSelector } from '@/store/hooks';

export function LoginScreen() {
  const dispatch = useAppDispatch();
  const recentAdminCreds = useAppSelector((state) => state.auth.recentSeedAdminCredentials);
  const [login, { isLoading }] = useLoginMutation();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      usernameOrEmail: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    try {
      const auth = await login(values).unwrap();
      dispatch(setSession(auth));
      toast.success(`Signed in as ${auth.user.fullName}`);
    } catch (err) {
      const problem = extractProblemDetail(err);
      toast.error(problem?.detail ?? 'Invalid username or password');
    }
  };

  const handleUseRecentAdmin = () => {
    if (!recentAdminCreds) return;
    setValue('usernameOrEmail', recentAdminCreds.username);
    setValue('password', recentAdminCreds.temporaryPassword);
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
            JWT RBAC Authentication
          </Badge>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 items-center justify-center p-6">
        <Card className="w-full">
          <CardHeader>
            <CardTitle className="text-xl">Sign In to Claims Workbench</CardTitle>
            <CardDescription>
              Sign in with an Admin or Claims Adjuster account to access your authorized caseload.
            </CardDescription>
          </CardHeader>

          <form onSubmit={handleSubmit(onSubmit)}>
            <CardContent className="flex flex-col gap-4">
              {recentAdminCreds && (
                <Alert>
                  <KeyRoundIcon />
                  <AlertTitle>Admin Credentials Available</AlertTitle>
                  <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs">
                      {recentAdminCreds.username} / {recentAdminCreds.temporaryPassword}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      onClick={handleUseRecentAdmin}
                    >
                      Fill Admin
                    </Button>
                  </AlertDescription>
                </Alert>
              )}

              <FieldGroup>
                <Field data-invalid={!!errors.usernameOrEmail}>
                  <FieldLabel htmlFor="usernameOrEmail">Username or Email</FieldLabel>
                  <Input
                    id="usernameOrEmail"
                    autoComplete="username"
                    placeholder="admin or sarah.chen@protectyou.com"
                    aria-invalid={!!errors.usernameOrEmail}
                    {...register('usernameOrEmail')}
                  />
                  {errors.usernameOrEmail && (
                    <FieldError>{errors.usernameOrEmail.message}</FieldError>
                  )}
                </Field>

                <Field data-invalid={!!errors.password}>
                  <FieldLabel htmlFor="loginPassword">Password</FieldLabel>
                  <Input
                    id="loginPassword"
                    type="password"
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    aria-invalid={!!errors.password}
                    {...register('password')}
                  />
                  {errors.password && <FieldError>{errors.password.message}</FieldError>}
                </Field>
              </FieldGroup>
            </CardContent>

            <CardFooter className="pt-4">
              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <Spinner data-icon="inline-start" />
                ) : (
                  <LogInIcon data-icon="inline-start" />
                )}
                Sign In
              </Button>
            </CardFooter>
          </form>
        </Card>
      </main>
    </div>
  );
}
