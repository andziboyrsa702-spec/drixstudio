import type { StudioTemplatePhoto } from "./live-graphic-template";

/**
 * 56 verified, freely-licensed real-world photographs downloaded locally from
 * Wikipedia / Wikimedia Commons (CC0, Public Domain, CC BY, CC BY-SA).
 * Full author & license attribution is stored in /public/templates/photos/CREDITS.json.
 * Zero AI-generated images. Works 100% offline inside the Electron desktop app.
 */
export const REAL_WORLD_TEMPLATE_PHOTOS: StudioTemplatePhoto[] = [
  // Stadiums (12)
  { id: "real-etihad-stadium", name: "Etihad Stadium, Manchester", category: "Sports", src: "/templates/photos/real-etihad-stadium.jpg", orientation: "landscape" },
  { id: "real-wembley-stadium", name: "Wembley Stadium, London", category: "Sports", src: "/templates/photos/real-wembley-stadium.jpg", orientation: "landscape" },
  { id: "real-bernabeu-stadium", name: "Santiago Bernabéu, Madrid", category: "Sports", src: "/templates/photos/real-bernabeu-stadium.jpg", orientation: "landscape" },
  { id: "real-camp-nou-stadium", name: "Camp Nou, Barcelona", category: "Sports", src: "/templates/photos/real-camp-nou-stadium.jpg", orientation: "landscape" },
  { id: "real-fnb-stadium", name: "FNB Stadium, Johannesburg", category: "Sports", src: "/templates/photos/real-fnb-stadium.jpg", orientation: "landscape" },
  { id: "real-cape-town-stadium", name: "Cape Town Stadium", category: "Sports", src: "/templates/photos/real-cape-town-stadium.jpg", orientation: "landscape" },
  { id: "real-old-trafford", name: "Old Trafford, Manchester", category: "Sports", src: "/templates/photos/real-old-trafford.jpg", orientation: "landscape" },
  { id: "real-anfield-stadium", name: "Anfield Stadium, Liverpool", category: "Sports", src: "/templates/photos/real-anfield-stadium.jpg", orientation: "landscape" },
  { id: "real-allianz-arena", name: "Allianz Arena, Munich", category: "Sports", src: "/templates/photos/real-allianz-arena.jpg", orientation: "landscape" },
  { id: "real-san-siro", name: "San Siro, Milan", category: "Sports", src: "/templates/photos/real-san-siro.jpg", orientation: "landscape" },
  { id: "real-maracana-stadium", name: "Maracanã Stadium, Rio", category: "Sports", src: "/templates/photos/real-maracana-stadium.jpg", orientation: "landscape" },
  { id: "real-msg-arena", name: "Madison Square Garden, NYC", category: "Sports", src: "/templates/photos/real-msg-arena.jpg", orientation: "landscape" },

  // World Cities & Landmarks (13)
  { id: "real-cape-town-mountain", name: "Table Mountain, Cape Town", category: "Cities", src: "/templates/photos/real-cape-town-mountain.jpg", orientation: "landscape" },
  { id: "real-johannesburg-skyline", name: "Johannesburg Skyline", category: "Cities", src: "/templates/photos/real-johannesburg-skyline.jpg", orientation: "landscape" },
  { id: "real-london-skyline", name: "Tower Bridge, London", category: "Cities", src: "/templates/photos/real-london-skyline.jpg", orientation: "landscape" },
  { id: "real-paris-eiffel", name: "Eiffel Tower, Paris", category: "Cities", src: "/templates/photos/real-paris-eiffel.jpg", orientation: "landscape" },
  { id: "real-new-york-manhattan", name: "Manhattan Skyline, NYC", category: "Cities", src: "/templates/photos/real-new-york-manhattan.jpg", orientation: "landscape" },
  { id: "real-tokyo-shibuya", name: "Shibuya Crossing, Tokyo", category: "Cities", src: "/templates/photos/real-tokyo-shibuya.jpg", orientation: "landscape" },
  { id: "real-dubai-skyline", name: "Burj Khalifa, Dubai", category: "Cities", src: "/templates/photos/real-dubai-skyline.jpg", orientation: "landscape" },
  { id: "real-sydney-opera", name: "Sydney Opera House", category: "Cities", src: "/templates/photos/real-sydney-opera.jpg", orientation: "landscape" },
  { id: "real-lagos-skyline", name: "Lagos Victoria Island", category: "Cities", src: "/templates/photos/real-lagos-skyline.jpg", orientation: "landscape" },
  { id: "real-nairobi-skyline", name: "Nairobi Skyline", category: "Cities", src: "/templates/photos/real-nairobi-skyline.jpg", orientation: "landscape" },
  { id: "real-rome-colosseum", name: "Colosseum, Rome", category: "Cities", src: "/templates/photos/real-rome-colosseum.jpg", orientation: "landscape" },
  { id: "real-rio-sugarloaf", name: "Sugarloaf Mountain, Rio", category: "Cities", src: "/templates/photos/real-rio-sugarloaf.jpg", orientation: "landscape" },
  { id: "real-singapore-marina", name: "Marina Bay Sands, Singapore", category: "Cities", src: "/templates/photos/real-singapore-marina.jpg", orientation: "landscape" },

  // Architecture, Music & Events (10)
  { id: "real-elbphilharmonie", name: "Elbphilharmonie, Hamburg", category: "Editorial", src: "/templates/photos/real-elbphilharmonie.jpg", orientation: "landscape" },
  { id: "real-guggenheim-bilbao", name: "Guggenheim Museum, Bilbao", category: "Editorial", src: "/templates/photos/real-guggenheim-bilbao.jpg", orientation: "landscape" },
  { id: "real-louvre-pyramid", name: "Louvre Pyramid, Paris", category: "Editorial", src: "/templates/photos/real-louvre-pyramid.jpg", orientation: "landscape" },
  { id: "real-sagrada-familia", name: "Sagrada Família, Barcelona", category: "Church", src: "/templates/photos/real-sagrada-familia.jpg", orientation: "landscape" },
  { id: "real-recording-console", name: "Analog Recording Console", category: "Podcast", src: "/templates/photos/real-recording-console.jpg", orientation: "landscape" },
  { id: "real-broadcast-mic", name: "Broadcast Studio Microphone", category: "Podcast", src: "/templates/photos/real-broadcast-mic.jpg", orientation: "landscape" },
  { id: "real-symphony-orchestra", name: "Symphony Orchestra Stage", category: "Events", src: "/templates/photos/real-symphony-orchestra.jpg", orientation: "landscape" },
  { id: "real-live-festival", name: "Live Music Festival Stage", category: "Events", src: "/templates/photos/real-live-festival.jpg", orientation: "landscape" },
  { id: "real-vinyl-turntable", name: "Vinyl Record Turntable", category: "Social", src: "/templates/photos/real-vinyl-turntable.jpg", orientation: "landscape" },
  { id: "real-fashion-runway", name: "Fashion Runway Show", category: "Social", src: "/templates/photos/real-fashion-runway.jpg", orientation: "landscape" },

  // Food, Craft, Nature, Automotive & Science (14)
  { id: "real-espresso-latte", name: "Specialty Espresso Pour", category: "Editorial", src: "/templates/photos/real-espresso-latte.jpg", orientation: "landscape" },
  { id: "real-sourdough-bread", name: "Artisan Sourdough Loaf", category: "Editorial", src: "/templates/photos/real-sourdough-bread.jpg", orientation: "landscape" },
  { id: "real-wine-cellar", name: "Oak Barrel Wine Cellar", category: "Editorial", src: "/templates/photos/real-wine-cellar.jpg", orientation: "landscape" },
  { id: "real-swiss-alps", name: "Matterhorn, Swiss Alps", category: "Editorial", src: "/templates/photos/real-swiss-alps.jpg", orientation: "landscape" },
  { id: "real-ocean-wave", name: "Ocean Surf Wave", category: "Sports", src: "/templates/photos/real-ocean-wave.jpg", orientation: "landscape" },
  { id: "real-woodworking-shop", name: "Woodworking Bench", category: "Editorial", src: "/templates/photos/real-woodworking-shop.jpg", orientation: "landscape" },
  { id: "real-pottery-wheel", name: "Ceramic Pottery Wheel", category: "Editorial", src: "/templates/photos/real-pottery-wheel.jpg", orientation: "landscape" },
  { id: "real-classic-porsche", name: "Classic Porsche 911", category: "Social", src: "/templates/photos/real-classic-porsche.jpg", orientation: "landscape" },
  { id: "real-cinema-camera", name: "ARRI Cinema Camera Set", category: "Social", src: "/templates/photos/real-cinema-camera.jpg", orientation: "landscape" },
  { id: "real-rocket-launch", name: "Apollo 11 Moon Landing", category: "Events", src: "/templates/photos/real-rocket-launch.jpg", orientation: "portrait" },
  { id: "real-solar-eclipse", name: "Total Solar Eclipse", category: "Events", src: "/templates/photos/real-solar-eclipse.jpg", orientation: "landscape" },
  { id: "real-earth-orbit", name: "Earth from Space Station", category: "Editorial", src: "/templates/photos/real-earth-orbit.jpg", orientation: "landscape" },
  { id: "real-robotics-arm", name: "Industrial Robotics Arm", category: "Editorial", src: "/templates/photos/real-robotics-arm.jpg", orientation: "landscape" },
  { id: "real-mechanical-watch", name: "Swiss Watch Movement", category: "Editorial", src: "/templates/photos/real-mechanical-watch.jpg", orientation: "landscape" },

  // Real Public/CC-Licensed Performers, Speakers & Athletes (7)
  { id: "real-people-violin", name: "String Quartet Performers", category: "Events", src: "/templates/photos/real-people-violin.jpg", orientation: "landscape" },
  { id: "real-people-chef", name: "Pastry Chef at Work", category: "Editorial", src: "/templates/photos/real-people-chef.jpg", orientation: "landscape" },
  { id: "real-people-speaker", name: "Keynote Conference Stage", category: "Events", src: "/templates/photos/real-people-speaker.jpg", orientation: "landscape" },
  { id: "real-people-runner", name: "Marathon Runners", category: "Sports", src: "/templates/photos/real-people-runner.jpg", orientation: "landscape" },
  { id: "real-people-cyclist", name: "Road Cycling Peloton", category: "Sports", src: "/templates/photos/real-people-cyclist.jpg", orientation: "landscape" },
  { id: "real-people-astronaut", name: "NASA Astronaut Spacewalk", category: "Events", src: "/templates/photos/real-people-astronaut.jpg", orientation: "landscape" },
  { id: "real-people-dj", name: "Live DJ Performance", category: "Events", src: "/templates/photos/real-people-dj.jpg", orientation: "landscape" },

  // Football Action & Iconic Grounds (8)
  { id: "topic-fb-corner", name: "Corner Kick Stadium Action", category: "Football", src: "/templates/photos/topic-fb-corner.jpg", orientation: "portrait" },
  { id: "topic-fb-goalkeeper", name: "Goalkeeper Diving Save", category: "Football", src: "/templates/photos/topic-fb-goalkeeper.jpg", orientation: "landscape" },
  { id: "topic-fb-penalty", name: "Penalty Kick Moment", category: "Football", src: "/templates/photos/topic-fb-penalty.jpg", orientation: "landscape" },
  { id: "topic-fb-kickoff", name: "Match Kick-Off Center Circle", category: "Football", src: "/templates/photos/topic-fb-kickoff.jpg", orientation: "landscape" },
  { id: "topic-fb-trophy", name: "Estadio Azteca Final", category: "Football", src: "/templates/photos/topic-fb-trophy.jpg", orientation: "landscape" },
  { id: "topic-fb-training", name: "Stadio Olimpico Rome", category: "Football", src: "/templates/photos/topic-fb-training.jpg", orientation: "landscape" },
  { id: "topic-fb-parc", name: "Parc des Princes Paris", category: "Football", src: "/templates/photos/topic-fb-parc.jpg", orientation: "landscape" },
  { id: "topic-fb-signal", name: "Signal Iduna Park Dortmund", category: "Football", src: "/templates/photos/topic-fb-signal.jpg", orientation: "landscape" },

  // Church, Cathedrals & Faith (7)
  { id: "topic-ch-cathedral", name: "Notre-Dame Cathedral Paris", category: "Church", src: "/templates/photos/topic-ch-cathedral.jpg", orientation: "landscape" },
  { id: "topic-ch-stained", name: "Cathedral Stained Glass Rose", category: "Church", src: "/templates/photos/topic-ch-stained.jpg", orientation: "portrait" },
  { id: "topic-ch-organ", name: "Grand Sanctuary Pipe Organ", category: "Church", src: "/templates/photos/topic-ch-organ.jpg", orientation: "landscape" },
  { id: "topic-ch-choir", name: "Gospel & Cathedral Choir", category: "Church", src: "/templates/photos/topic-ch-choir.jpg", orientation: "landscape" },
  { id: "topic-ch-westminster", name: "Westminster Abbey Interior", category: "Church", src: "/templates/photos/topic-ch-westminster.jpg", orientation: "portrait" },
  { id: "topic-ch-candles", name: "Candlelight Prayer Vigil", category: "Church", src: "/templates/photos/topic-ch-candles.jpg", orientation: "landscape" },
  { id: "topic-ch-bible", name: "Open Scripture Study Book", category: "Church", src: "/templates/photos/topic-ch-bible.jpg", orientation: "landscape" },

  // School, Campus & Education (5)
  { id: "topic-sc-library", name: "University Historic Library", category: "School", src: "/templates/photos/topic-sc-library.jpg", orientation: "landscape" },
  { id: "topic-sc-lecture", name: "University Lecture Hall", category: "School", src: "/templates/photos/topic-sc-lecture.jpg", orientation: "landscape" },
  { id: "topic-sc-chalkboard", name: "Mathematics Blackboard Class", category: "School", src: "/templates/photos/topic-sc-chalkboard.jpg", orientation: "landscape" },
  { id: "topic-sc-classroom", name: "Modern School Classroom", category: "School", src: "/templates/photos/topic-sc-classroom.jpg", orientation: "landscape" },
  { id: "topic-cl-books", name: "Reading Room Book Stacks", category: "School", src: "/templates/photos/topic-cl-books.jpg", orientation: "landscape" },

  // News, Parliament & Global Desks (5)
  { id: "topic-nw-briefing", name: "White House Press Briefing", category: "News", src: "/templates/photos/topic-nw-briefing.jpg", orientation: "landscape" },
  { id: "topic-nw-parliament", name: "UK Parliament Chamber", category: "News", src: "/templates/photos/topic-nw-parliament.jpg", orientation: "landscape" },
  { id: "topic-nw-stock", name: "Stock Exchange Trading Floor", category: "News", src: "/templates/photos/topic-nw-stock.jpg", orientation: "portrait" },
  { id: "topic-nw-ballot", name: "Election Polling Station", category: "News", src: "/templates/photos/topic-nw-ballot.jpg", orientation: "portrait" },
  { id: "topic-nw-capetown-parl", name: "Houses of Parliament Cape Town", category: "News", src: "/templates/photos/topic-nw-capetown-parl.jpg", orientation: "landscape" },

  // Business, Energy & Infrastructure (7)
  { id: "topic-bz-port", name: "Container Shipping Terminal", category: "Business", src: "/templates/photos/topic-bz-port.jpg", orientation: "landscape" },
  { id: "topic-bz-wind", name: "Offshore Wind Turbine Farm", category: "Business", src: "/templates/photos/topic-bz-wind.jpg", orientation: "landscape" },
  { id: "topic-bz-solar", name: "Utility Solar Power Array", category: "Business", src: "/templates/photos/topic-bz-solar.jpg", orientation: "landscape" },
  { id: "topic-bz-plane", name: "Commercial Jet Takeoff", category: "Business", src: "/templates/photos/topic-bz-plane.jpg", orientation: "landscape" },
  { id: "topic-bz-office", name: "Glass Financial Tower", category: "Business", src: "/templates/photos/topic-bz-office.jpg", orientation: "landscape" },
  { id: "topic-bz-bridge", name: "Golden Gate Bridge Span", category: "Business", src: "/templates/photos/topic-bz-bridge.jpg", orientation: "landscape" },
  { id: "topic-bz-data", name: "Modern Cloud Data Center", category: "Business", src: "/templates/photos/topic-bz-data.jpg", orientation: "landscape" },

  // Weather & Atmosphere (6)
  { id: "topic-wx-lightning", name: "Thunderstorm Lightning Strike", category: "Weather", src: "/templates/photos/topic-wx-lightning.jpg", orientation: "landscape" },
  { id: "topic-wx-aurora", name: "Northern Lights Aurora Sky", category: "Weather", src: "/templates/photos/topic-wx-aurora.jpg", orientation: "landscape" },
  { id: "topic-wx-rainbow", name: "Double Rainbow Horizon", category: "Weather", src: "/templates/photos/topic-wx-rainbow.jpg", orientation: "landscape" },
  { id: "topic-wx-lighthouse", name: "Coastal Storm Lighthouse", category: "Weather", src: "/templates/photos/topic-wx-lighthouse.jpg", orientation: "portrait" },
  { id: "topic-wx-supercell", name: "Supercell Storm Clouds", category: "Weather", src: "/templates/photos/topic-wx-supercell.jpg", orientation: "landscape" },
  { id: "topic-wx-snow", name: "Winter Snowfall Mountains", category: "Weather", src: "/templates/photos/topic-wx-snow.jpg", orientation: "landscape" },

  // Health & Science (4)
  { id: "topic-hl-hospital", name: "Modern Surgical Operating Room", category: "Health", src: "/templates/photos/topic-hl-hospital.jpg", orientation: "landscape" },
  { id: "topic-hl-microscope", name: "Clinical Research Microscope", category: "Health", src: "/templates/photos/topic-hl-microscope.jpg", orientation: "portrait" },
  { id: "topic-hl-dna", name: "Biomedical Research Lab", category: "Health", src: "/templates/photos/topic-hl-dna.jpg", orientation: "portrait" },
  { id: "topic-hl-yoga", name: "Sunrise Wellness Practice", category: "Health", src: "/templates/photos/topic-hl-yoga.jpg", orientation: "landscape" },

  // Music, Culture & Markets (4)
  { id: "topic-ms-piano", name: "Concert Grand Piano Keys", category: "Music", src: "/templates/photos/topic-ms-piano.jpg", orientation: "portrait" },
  { id: "topic-cl-museum", name: "Art Museum Exhibition Hall", category: "Events", src: "/templates/photos/topic-cl-museum.jpg", orientation: "landscape" },
  { id: "topic-cl-theatre", name: "Historic Opera Theatre Hall", category: "Events", src: "/templates/photos/topic-cl-theatre.jpg", orientation: "landscape" },
  { id: "topic-cl-market", name: "Night Lantern Street Market", category: "Social", src: "/templates/photos/topic-cl-market.jpg", orientation: "landscape" }
];
