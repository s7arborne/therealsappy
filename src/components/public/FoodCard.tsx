import Image from "next/image";
import { MapPin, UtensilsCrossed } from "lucide-react";
import type { FoodSpot, FoodVisit } from "@prisma/client";
import { formatDay } from "@/lib/dates";
import { RatingStars } from "./RatingStars";

type Spot = FoodSpot & { visits: FoodVisit[] };

/** A place to eat, with the date of the last visit (or the city, on the wishlist) beside it. */
export function FoodCard({ spot }: { spot: Spot }) {
  const been = spot.status === "been";
  const place = [spot.area, been && spot.city].filter(Boolean).join(", "); // the wishlist shows the city beside the card
  const visits = spot.visits;

  return (
    <article className="entry">
      <div className="entry-meta wrap">{been ? visits[0] && formatDay(visits[0].date) : spot.city}</div>
      <div className="entry-card">
        <div className="entry-body food-body">
          <span className="poster-frame square food-photo">
            {spot.imageUrl
              ? <Image src={spot.imageUrl} alt="" fill sizes="110px" style={{ objectFit: "cover" }} />
              : <span className="poster-fallback"><span className="dash-icon"><UtensilsCrossed size={16} strokeWidth={1.7} aria-hidden /></span></span>}
          </span>
          <div className="entry-content">
            <div className="entry-head">
              <h2 className="entry-title">{spot.name}</h2>
              {been && <RatingStars stars={spot.stars} />}
            </div>
            <p className="food-line">
              {[spot.cuisine, place].filter(Boolean).join(" · ")}
              {spot.priceLevel && (
                <>
                  {(spot.cuisine || place) && " ·\u00a0"}
                  <span aria-hidden>{"$".repeat(spot.priceLevel)}</span>
                  <span className="sr-only">Price level {spot.priceLevel} of 4</span>
                </>
              )}
            </p>
            {been && spot.whatToOrder && <p className="food-text"><b>Order</b> {spot.whatToOrder}</p>}
            {been && spot.notes && <p className="food-text">{spot.notes}</p>}
            {!been && spot.whyGo && <p className="food-text">{spot.whyGo}</p>}
            {!been && spot.suggestedBy && <p className="food-text"><b>Suggested by</b> {spot.suggestedBy}</p>}
            {been && (visits.length > 1 || visits[0]?.note) && (
              <details className="food-visits">
                <summary>{visits.length === 1 ? "1 visit" : `${visits.length} visits`}</summary>
                <ul>{visits.map(v => <li key={v.id}>{formatDay(v.date)}{v.note && ` — ${v.note}`}</li>)}</ul>
              </details>
            )}
            {(spot.tags.length > 0 || spot.mapsUrl) && (
              <div className="food-foot">
                {spot.tags.map(t => <span key={t} className="entry-tag">{t}</span>)}
                {spot.mapsUrl && (
                  <a href={spot.mapsUrl} target="_blank" rel="noopener noreferrer" className="wallpaper-download" aria-label={`${spot.name} on Google Maps`}>
                    <MapPin size={14} strokeWidth={1.7} aria-hidden />Map
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
