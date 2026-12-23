'use client'

import { Check, Copy, Loader2, MailCheck, RefreshCw, Send, WifiOff } from 'lucide-react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useRef, useState } from 'react'
import { trpc } from '@/lib/trpc'
import { toast } from '@/components/ui/toast'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

/**
 * Clé de session : un seul envoi automatique par adresse et par onglet —
 * un rafraîchissement ne spamme ni Resend (quota 100/jour) ni la boîte mail.
 */
function autoSendKey(email: string) {
  return `planb_verify_sent:${email.trim().toLowerCase()}`
}

/**
 * VÉRIFICATION EMAIL — saisie du code à 6 chiffres.
 *
 * Le code part AUTOMATIQUEMENT à l'arrivée sur la page (une seule fois par
 * session) : l'utilisateur n'a plus à cliquer sur « Renvoyer ». Si l'e-mail
 * n'arrive pas, la page lit `auth.deliveryStatus()` et, quand l'envoi n'est
 * pas opérationnel, elle explique pourquoi et affiche le code.
 */
function VerifyForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const emailParam = searchParams.get('email') ?? ''
  const codeParam = searchParams.get('code') ?? ''
  const noticeParam = searchParams.get('notice') ?? ''

  const { data: me, isLoading: meLoading } = trpc.auth.me.useQuery(undefined, { retry: false })
  const { data: delivery } = trpc.auth.deliveryStatus.useQuery(undefined, {
    retry: false,
    staleTime: 60_000,
  })
  const [email, setEmail] = useState(emailParam)
  const [code, setCode] = useState(codeParam)
  // Code affiché à l'écran : uniquement s'il n'a pas pu partir par e-mail.
  const [shownCode, setShownCode] = useState(codeParam || null)
  const [notice, setNotice] = useState<string | null>(noticeParam || null)
  const [copied, setCopied] = useState(false)
  const utils = trpc.useUtils()
  const autoSendRef = useRef(false) // double montée React → un seul appel
  const wasAutoRef = useRef(false) // dernier envoi déclenché à l'arrivée ?

  useEffect(() => {
    if (!emailParam && me?.email) setEmail(me.email)
  }, [emailParam, me])

  const verify = trpc.auth.verifyEmail.useMutation({
    onSuccess: async () => {
      await utils.auth.me.invalidate()
      toast.success('Email vérifié ! Bienvenue sur Plan B 🎉')
      router.push('/')
      router.refresh()
    },
    onError: (err) => toast.error('Code invalide', err.message),
  })

  const resend = trpc.auth.resendCode.useMutation({
    onSuccess: (res) => {
      if (res.fallbackCode) {
        // Aucun e-mail n'est parti : on montre le code et la raison exacte.
        setShownCode(res.fallbackCode)
        setCode(res.fallbackCode)
        setNotice(res.notice ?? null)
        toast.info('Nouveau code généré', res.notice ?? 'Il est affiché ci-dessous.')
      } else {
        setShownCode(null)
        setNotice(null)
        toast.success(
          wasAutoRef.current ? 'Code envoyé à votre adresse' : 'Code renvoyé par email',
          `Consultez la boîte ${email} (et les spams).`,
        )
      }
    },
    onError: (err) => {
      // Hors quota : on libère la session pour qu'un rafraîchissement
      // réessaie l'envoi automatique. En quota atteint, on garde le verrou
      // (réessayer ne ferait qu'empiler les erreurs).
      const rateLimited = err.data?.code === 'TOO_MANY_REQUESTS'
      if (!rateLimited && wasAutoRef.current && email) {
        try {
          sessionStorage.removeItem(autoSendKey(email))
        } catch {
          /* stockage indisponible : le garde-fou de page suffit */
        }
      }
      toast.error(err.message)
    },
  })

  // ARRIVÉE SUR LA PAGE : le code part tout seul (une fois par session et
  // par adresse). C'est ce chemin — resendCode — qui a fait ses preuves ;
  // l'inscription ne l'envoie plus de son côté pour n'avoir qu'un seul envoi.
  useEffect(() => {
    if (autoSendRef.current) return
    if (!email || codeParam) return // code déjà transmis dans l'URL : affiché
    if (meLoading || me?.emailVerified) return
    try {
      if (sessionStorage.getItem(autoSendKey(email))) return
      sessionStorage.setItem(autoSendKey(email), '1')
    } catch {
      /* pas de sessionStorage : le garde-fou ref suffit */
    }
    autoSendRef.current = true
    wasAutoRef.current = true
    resend.mutate({ email })
  }, [email, codeParam, meLoading, me, resend])

  // Déjà vérifié → accueil
  useEffect(() => {
    if (me?.emailVerified) router.replace('/')
  }, [me, router])

  const copyCode = async () => {
    if (!shownCode) return
    try {
      await navigator.clipboard.writeText(shownCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      toast.info('Copie impossible', `Code : ${shownCode}`)
    }
  }

  if (meLoading) return null

  // L'envoi d'e-mails est-il opérationnel ?
  const emailReady = Boolean(delivery?.email)
  const testSender = Boolean(delivery?.testSender)

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MailCheck className="h-5 w-5 text-primary-600" aria-hidden /> Vérifiez votre email
        </CardTitle>
        <CardDescription>
          Saisissez le code à 6 chiffres envoyé à <strong>{email || 'votre adresse'}</strong>. Il
          expire après 15 minutes.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Envoi en cours (arrivée automatique ou bouton « Renvoyer ») */}
        {resend.isPending && (
          <p
            role="status"
            className="flex items-center justify-center gap-1.5 text-center text-xs text-fg-muted"
          >
            <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
            Envoi du code à {email || 'votre adresse'}…
          </p>
        )}

        {/* 1. Aucun service e-mail configuré */}
        {delivery && !emailReady && (
          <div
            role="status"
            className="rounded-xl border border-warning-500/40 bg-warning-50 px-3.5 py-3 text-sm dark:bg-warning-500/10"
          >
            <p className="flex items-center gap-1.5 font-semibold text-warning-700 dark:text-warning-400">
              <WifiOff className="h-4 w-4 shrink-0" aria-hidden />
              Aucun e-mail ne peut être envoyé pour l’instant
            </p>
            <p className="mt-1 text-xs text-fg-muted">
              Le service d’envoi (Resend) n’est pas configuré sur Plan B. Votre code s’affiche donc
              directement ici, généré automatiquement à l’arrivée sur cette page.
            </p>
          </div>
        )}

        {/* 2. Service configuré mais expéditeur de test (Resend n'envoie qu'à votre propre adresse) */}
        {delivery && emailReady && testSender && (
          <div
            role="status"
            className="rounded-xl border border-warning-500/40 bg-warning-50 px-3.5 py-3 text-sm dark:bg-warning-500/10"
          >
            <p className="flex items-center gap-1.5 font-semibold text-warning-700 dark:text-warning-400">
              <Send className="h-4 w-4 shrink-0" aria-hidden />
              Adresse d’expédition de test
            </p>
            <p className="mt-1 text-xs text-fg-muted">
              Plan B envoie depuis <code className="text-[11px]">{delivery.from}</code>. Tant que
              votre domaine n’est pas vérifié chez Resend, les e-mails ne partent QUE vers l’adresse
              du compte Resend. Si vous ne recevez rien, utilisez « Renvoyer un code » : il
              s’affichera ici.
            </p>
          </div>
        )}

        {/* 3. Le code, quand il n'a pas pu partir */}
        {shownCode && (
          <div
            role="status"
            className="rounded-xl border border-primary-500/40 bg-primary-50 px-3.5 py-3 text-center dark:bg-primary-950"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-primary-700 dark:text-primary-300">
              Votre code de vérification
            </p>
            <p className="mt-1 text-3xl font-black tracking-[0.35em] text-fg">{shownCode}</p>
            <Button type="button" variant="ghost" size="sm" className="mt-2" onClick={copyCode}>
              {copied ? (
                <>
                  <Check className="h-4 w-4" aria-hidden /> Copié
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden /> Copier le code
                </>
              )}
            </Button>
            {notice && <p className="mt-1 text-[11px] text-fg-muted">{notice}</p>}
          </div>
        )}

        <div>
          <Label htmlFor="verify-email">Email</Label>
          <Input
            id="verify-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </div>

        <div>
          <Label htmlFor="verify-code">Code à 6 chiffres</Label>
          <Input
            id="verify-code"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={6}
            placeholder="123456"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className="text-center text-2xl font-bold tracking-[0.5em]"
            autoComplete="one-time-code"
          />
        </div>

        <Button
          className="w-full"
          disabled={verify.isPending || code.length !== 6 || !email}
          onClick={() => verify.mutate({ target: email, code })}
        >
          {verify.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          ) : (
            <MailCheck className="h-4 w-4" aria-hidden />
          )}
          Vérifier mon email
        </Button>

        <Button
          variant={emailReady ? 'ghost' : 'secondary'}
          className="w-full"
          disabled={resend.isPending || !email}
          onClick={() => {
            wasAutoRef.current = false
            resend.mutate({ email })
          }}
        >
          <RefreshCw className="h-4 w-4" aria-hidden />
          {emailReady ? 'Renvoyer un code' : 'Générer mon code à l’écran'}
        </Button>

        <p className="text-center text-sm text-fg-muted">
          <Link href="/login" className="font-semibold text-primary-600 hover:underline">
            ← Retour à la connexion
          </Link>
          {' · '}
          <Link href="/" className="font-semibold text-primary-600 hover:underline">
            Continuer sans vérifier
          </Link>
        </p>
      </CardContent>
    </Card>
  )
}

export default function VerifyPage() {
  return (
    <Suspense fallback={null}>
      <VerifyForm />
    </Suspense>
  )
}
