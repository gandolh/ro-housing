import type { FastifyPluginAsyncZod } from "@fastify/type-provider-zod";
import { z } from "zod";
import { errorSchema, listingListSchema, listingParamsSchema, listingQuerySchema } from "./schema.ts";
import { listListings, setStarred } from "./store.ts";

export const listingsRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    "/api/listings",
    { schema: { querystring: listingQuerySchema, response: { 200: listingListSchema } } },
    async (req) => {
      const { q, maxPrice, rooms, source, starred, sort } = req.query;
      const rows = listListings({
        q,
        maxPrice,
        rooms: rooms === undefined ? [] : rooms.split(",").map(Number),
        source,
        starred: starred === "1",
        sort: sort ?? "newest",
      });
      return rows.map((r) => ({
        id: r.id,
        sourceId: r.source_id,
        sourceUid: r.source_uid,
        url: r.url,
        title: r.title,
        priceEur: r.price_eur,
        pricePlusVat: r.price_plus_vat === 1,
        rooms: r.rooms,
        sqm: r.sqm,
        location: r.location,
        firstSeen: r.first_seen,
        lastSeen: r.last_seen,
        starred: r.starred_at !== null,
        gone: r.gone_at !== null,
        history: r.history.map((h) => ({
          observedAt: h.observed_at,
          priceEur: h.price_eur,
        })),
      }));
    },
  );

  for (const [method, starred] of [
    ["put", true],
    ["delete", false],
  ] as const) {
    app[method](
      "/api/listings/:id/star",
      { schema: { params: listingParamsSchema, response: { 204: z.null(), 400: errorSchema, 404: errorSchema } } },
      async (req, reply) => {
        if (!setStarred(req.params.id, starred, Date.now())) return reply.code(404).send({ error: "not found" });
        return reply.code(204).send(null);
      },
    );
  }
};
