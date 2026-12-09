'use client'

import { useActionState, useId, useState } from 'react'
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react'
import { login, type LoginState } from '@/app/actions/auth'
import { cn } from '@/lib/utils'

export function LoginForm({ next, notice }: { next?: string; notice?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, undefined)
  const [show, setShow] = useState(false)
  const uid = useId()
  const userErr = state?.fieldErrors?.username
  const passErr = state?.fieldErrors?.password
  const banner = state?.error ?? (state ? undefined : notice)

  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      {next && <input type="hidden" name="next" value={next} />}

      {banner && (
        <div
          role="alert"
          className={cn(
            'flex items-start gap-3 rounded-lg border px-4 py-3 text-sm',
            state?.error ? 'border-primary/50 bg-primary/10 text-foreground' : 'border-gold/40 bg-gold/10 text-foreground',
          )}
        >
          <AlertCircle className={cn('mt-0.5 size-4 shrink-0', state?.error ? 'text-primary' : 'text-gold')} aria-hidden="true" />
          <p>{banner}</p>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <label htmlFor={`${uid}-user`} className="text-sm font-semibold">
          Username
        </label>
        <input
          id={`${uid}-user`}
          name="username"
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          defaultValue={state?.username ?? ''}
          aria-invalid={Boolean(userErr)}
          aria-describedby={userErr ? `${uid}-user-err` : undefined}
          className={field(Boolean(userErr))}
          placeholder="Your section username"
        />
        {userErr && (
          <p id={`${uid}-user-err`} className="text-sm text-primary">
            {userErr}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor={`${uid}-pass`} className="text-sm font-semibold">
          Password
        </label>
        <div className="relative">
          <input
            id={`${uid}-pass`}
            name="password"
            type={show ? 'text' : 'password'}
            autoComplete="current-password"
            required
            aria-invalid={Boolean(passErr)}
            aria-describedby={passErr ? `${uid}-pass-err` : undefined}
            className={cn(field(Boolean(passErr)), 'pr-12')}
            placeholder="Password"
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? 'Hide password' : 'Show password'}
            aria-pressed={show}
            className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-lg text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring"
          >
            {show ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
          </button>
        </div>
        {passErr && (
          <p id={`${uid}-pass-err`} className="text-sm text-primary">
            {passErr}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={pending}
        className="group mt-1 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 text-base font-semibold text-primary-foreground shadow-lg shadow-primary/25 transition-[transform,background-color] duration-200 hover:bg-primary/90 active:scale-[0.99] disabled:cursor-wait disabled:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        {pending ? (
          <>
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Signing in…
          </>
        ) : (
          <>
            Log in
            <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
          </>
        )}
      </button>
    </form>
  )
}

function field(invalid: boolean) {
  return cn(
    'h-12 w-full rounded-lg border bg-background/60 px-4 text-base text-foreground placeholder:text-muted-foreground/60 transition-[border-color,box-shadow] outline-none focus:border-primary focus:ring-4 focus:ring-primary/20',
    invalid ? 'border-primary' : 'border-border',
  )
}
