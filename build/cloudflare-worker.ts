import site from './sites-worker';
import { cloudflareRequest } from '../server/cloudflare-auth.mjs';
import { policy } from '../server/journal-store.mjs';

declare const __SITE_REVISION__: string;

// Meta Pixel for the existing "Jamaal Treasures - Pixel" dataset. Injected
// here, at the one point every HTML response passes through, so the snapshot
// pages, event details, service pages, journal and events board all carry the
// same base code without editing their shells or renderers.
const META_PIXEL_ID = '1506175481268916';
const META_PIXEL_SNIPPET = `<!-- Meta Pixel Code -->
<script>
!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '${META_PIXEL_ID}');
fbq('track', 'PageView');
</script>
<noscript><img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=${META_PIXEL_ID}&ev=PageView&noscript=1"/></noscript>
<!-- End Meta Pixel Code -->
`;

export default {
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext) {
    const path = new URL(request.url).pathname;
    if (path === '/__deployment' && ['GET', 'HEAD'].includes(request.method)) {
      return Response.json({ commit: __SITE_REVISION__, host: 'Cloudflare Workers' }, {
        headers: { 'Cache-Control': 'no-store' },
      });
    }
    const response = await site.fetch(cloudflareRequest(request, env, policy.ownerEmail), env, ctx);
    if (!response.headers.get('Content-Type')?.includes('text/html')) return response;
    let result: Response;
    if (request.method === 'GET' && response.status === 200) {
      const html = await response.text();
      if (html.includes('</head>') && !html.includes(META_PIXEL_ID)) {
        const headers = new Headers(response.headers);
        headers.delete('Content-Length');
        headers.delete('Content-Encoding');
        headers.delete('ETag');
        result = new Response(html.replace('</head>', META_PIXEL_SNIPPET + '</head>'), {
          status: response.status,
          statusText: response.statusText,
          headers,
        });
      } else {
        result = new Response(html, response);
      }
    } else {
      result = new Response(response.body, response);
    }
    result.headers.set('X-JT-Deployment', __SITE_REVISION__);
    const ray = request.headers.get('cf-ray');
    if (ray) result.headers.set('X-JT-Request-ID', ray);
    // Temporary, path-only evidence for the first-tap incident. No queries,
    // cookies, IPs or user agents. Expire automatically after the follow-up day.
    if (Date.now() < Date.parse('2026-10-20T23:00:00Z') && /^\/(?:events\/?|dessert-wars-orlando(?:\.html)?\/?)?$/.test(path)) {
      console.log(JSON.stringify({ event: 'page_response', path, status: result.status,
        snapshot: result.headers.get('X-JT-Snapshot-Key'), commit: __SITE_REVISION__, ray,
        colo: request.cf?.colo ?? null,
        // Cloudflare may add its final cache status after the Worker returns.
        upstreamCacheStatus: response.headers.get('cf-cache-status'),
      }));
    }
    return result;
  },
};
