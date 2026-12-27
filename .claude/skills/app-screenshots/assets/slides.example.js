window.SLIDES = {
  "01-airport-type-and-passengers": {
    product: "maps",
    version: "1.15.0",
    date: "25 December 2026",
    theme: "light",
    title: "Airport type and passengers",
    sentence: "Each airport's card says what kind of airport it is and how many passengers it has a year.",
    credit: "© OpenStreetMap contributors",
    stage: () => piece("frankfurt-card-light.png", { x: 21.5, y: 81, w: 395.5, h: 252 }, { page: 960, radius: 24 }),
  },
  "02-closed-runways": {
    product: "app",
    version: "2.184.0",
    date: "24 December 2026",
    theme: "dark",
    title: "Closed runways and taxiways in red",
    sentence: "MyPreflight Map reads the ATIS and the NOTAMs. Press the red to see why it's closed.",
    note: "Demo flight.",
    credit: "© OpenStreetMap contributors",
    stage: () => closeUp("closures-popup-dark.png", { x: 45, y: 200, w: 364, h: 290 }, { page: 580 }),
  },
};
