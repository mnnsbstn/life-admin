interface ResendInboundHintProps {
  appOrigin: string;
  resendInboundConfigured: boolean;
  inboxAutoApplyConfigured: boolean;
}

export function ResendInboundHint({
  appOrigin,
  resendInboundConfigured,
  inboxAutoApplyConfigured,
}: ResendInboundHintProps) {
  const webhookUrl = `${appOrigin.replace(/\/$/, "")}/api/inbox/resend`;

  return (
    <div className="flex flex-col gap-2 text-sm text-muted-foreground">
      <p>
        Resend-Webhook (Svix):{" "}
        <code className="break-all rounded bg-muted px-1 text-xs">
          {webhookUrl}
        </code>
      </p>
      <p>
        Server-Env:{" "}
        <code className="rounded bg-muted px-1 text-xs">RESEND_API_KEY</code> +{" "}
        <code className="rounded bg-muted px-1 text-xs">
          RESEND_WEBHOOK_SECRET
        </code>
        {resendInboundConfigured ? (
          <span className="text-foreground"> — erkannt</span>
        ) : (
          <span> — noch nicht gesetzt (Vercel Production)</span>
        )}
      </p>
      {inboxAutoApplyConfigured ? (
        <p>
          Auto-Apply aktiv (
          <code className="rounded bg-muted px-1 text-xs">
            INBOX_WEBHOOK_AUTO_APPLY
          </code>
          ).
        </p>
      ) : (
        <p>
          Nur Parse standardmäßig; optional{" "}
          <code className="rounded bg-muted px-1 text-xs">
            INBOX_WEBHOOK_AUTO_APPLY
          </code>{" "}
          +{" "}
          <code className="rounded bg-muted px-1 text-xs">
            INBOX_WEBHOOK_HOUSEHOLD_ID
          </code>
          .
        </p>
      )}
      <p className="text-xs">
        Schritt-für-Schritt:{" "}
        <code className="rounded bg-muted px-1">docs/RESEND_INBOUND.md</code>
      </p>
    </div>
  );
}