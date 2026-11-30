# SugboLimpyo

Mobile-first trash and drainage reporting for a Cebu City barangay pilot.

## Requirements

- Node.js 20.19+ or 22.12+
- A Supabase project

## Local setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and set:
   - `VITE_SUPABASE_URL`: copy the Project URL from the Supabase project Connect dialog.
   - `VITE_SUPABASE_PUBLISHABLE_KEY`: copy the browser-safe publishable key (`sb_publishable_...`) from Connect or Settings > API Keys. Do not use a secret key.
3. In the Supabase SQL Editor, run `supabase/migrations/202611300001_initial_schema.sql`, then `supabase/migrations/202611300002_optional_reporter_contact.sql`, in that order.
4. Run `supabase/seed.sql` to add all 80 Cebu City barangays and 20 clearly labeled demonstration reports distributed across several neighborhoods.
5. Start the app with `npm run dev`. Run `npm run build` to type-check and create a production build in `dist/`.

The browser app needs the public Supabase key to submit reports, track report codes, load the public map, and sign in admins. Local preview without credentials is intentionally read-only.

## Maps

Maps use Leaflet with OpenStreetMap tiles, and landmark search uses the free Photon geocoder (photon.komoot.io), which is built on OpenStreetMap data. No API key is needed. When a reporter types a landmark, the app shows suggestions near Cebu, and choosing one (or pressing Enter) pins it. Tapping the map or dragging the pin shows the nearest address.

## Barangay admin access

Create an admin account in **Supabase Authentication → Users** (disable public sign-ups for the project). Copy its user UUID, then assign it to the barangay it serves using the SQL Editor. Replace `Barangay Name` with one of the seeded city barangays:

```sql
insert into public.admins (id, barangay_id)
select 'AUTH_USER_UUID'::uuid, id
from public.barangays
where name = 'Barangay Name';
```

The resident form lets people choose from all 80 barangays listed for Cebu City by the [Philippine Statistics Authority's Philippine Standard Geographic Code](https://psa.gov.ph/classification/psgc/barangays/0730600000). Admin assignment changes should be made through the trusted Supabase dashboard or another server-side process, never by exposing a service-role key in the browser. RLS limits report access and status updates to the assigned barangay.

## Storage and privacy

The migrations create a public `report-photos` bucket for report and cleanup images, with a 5 MB image limit. Public map results include only location, report type, status, and submission date. Reporter name/contact are returned only through barangay-admin report access and are not included in public tracking or CSV exports.

## PWA and deployment

The web manifest and service worker provide an installable app shell and cache same-origin static assets as they are loaded. Deploy the contents of `dist/` to a static host over HTTPS; configure the host to serve `index.html` for the app route. Report submission and Supabase data still require a network connection.

Open the deployed site on Android Chrome and use **Install app** / **Add to Home screen**. Location capture requires the user's permission and a secure context (HTTPS, or localhost during development).

## Sample data

`supabase/seed.sql` creates 20 synthetic demonstration reports distributed around Cebu City. Their locations are illustrative, not verified incident locations; the sample photo URLs are public placeholders. Replace them with consented pilot media and real, verified reports before presenting operational or City Hall results.
