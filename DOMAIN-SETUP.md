# app.simaagencies.co.za

The custom domain is attached to the Sima One Site. Its certificate is pending DNS validation. The default Sites address includes the account's workspace label; the custom hostname removes that label from the address customers use.

In the DNS zone for simaagencies.co.za, add these records if they do not already exist. Check for an existing conflicting app record before changing it.

| Type | Name | Value |
|---|---|---|
| CNAME | app | custom-domains.chatgpt.site. |
| TXT | _openai-site-verification.app | openai-site-verification=UC24V9xHQvBeM3pporU3uvKL2ZdpJDfAgZLS6ukT7fA |
| TXT | _cf-custom-hostname.app | 0ef85923-c9dc-4c3e-9f12-738f374cb801 |

Use the provider's normal TTL. The main website and mail records do not need to change. Sites must confirm the custom hostname and SSL certificate as active before treating the new URL as ready. Connecting the domain does not change the Site's existing access policy.
