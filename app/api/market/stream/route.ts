import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { can, getEntitlements } from "@/lib/features";
import { startDemoDepth, subscribeLiveDepth } from "@/lib/market/depth-stream";
import { getSymbol } from "@/lib/symbols";
import type { DepthSnapshot } from "@/lib/market/depth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Server-sent events: the depth book for one symbol, live or synthetic. */
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return new Response("Not signed in.", { status: 401 });
  if (!can(getEntitlements(user), "chart.live")) {
    return new Response("The chart is not in your plan.", { status: 403 });
  }

  // Vela names a market "VENUE:TICKER" (a switch inside the chart sends that form).
  const raw = request.nextUrl.searchParams.get("symbol") ?? "";
  const ticker = raw.includes(":") ? (raw.split(":").pop() ?? raw) : raw;
  const symbol = getSymbol(ticker);
  if (!symbol) return new Response("Unknown symbol.", { status: 400 });

  const encoder = new TextEncoder();
  let stop: (() => void) | null = null;
  let closed = false;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (payload: DepthSnapshot) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(payload)}\n\n`));
        } catch {
          /* the client went away */
        }
      };

      try {
        stop = await subscribeLiveDepth(symbol, send);
      } catch {
        stop = startDemoDepth(symbol, (snapshot) =>
          send({ ...snapshot, note: "Live depth is not available. This is a demo book." }),
        );
      }

      if (closed) {
        stop?.();
        return;
      }

      const ping = setInterval(() => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(`: ping\n\n`));
        } catch {
          /* the client went away */
        }
      }, 15000);

      const previous = stop!;
      stop = () => {
        clearInterval(ping);
        previous();
      };

      request.signal.addEventListener("abort", () => {
        closed = true;
        stop?.();
      });
    },
    cancel() {
      closed = true;
      stop?.();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
