# Roman Empire 2.8

Base: 2.7.0 Living World including frames/sign hotfix. Existing world routes,
settlements, inventory, home, Tycoon and Living contracts must keep their IDs.

- Load capital additions and three settlement scenes separately; each registers
  nearby geometry, routes and interaction targets. Keep the existing terrain,
  gently grade new reserved lots/roads only. Indoors use isolated cells sharing
  the same player position schema, with only occupied cells loaded.
- Fund purchases from the existing denarii and trade ledgers. Reuse shared
  Sweet Home lots and visual editor; link public amenities and a fifth,
  budgeted authoritative Roman stream. Prices, location, timed action outcomes
  and replay guards are host-derived. Waypoints and the city chart use actual
  coordinates.
- Integrate venues, dining, imperial progress, race, paid group transit,
  Pompei villa and water activities. Test their connected route using two
  independent browser profiles, and verify old migration/backups and round trips.
- Run rendering/memory comparison against the 2.7 hotfix. Release exact verified
  production to the existing repository only after integration checks.
