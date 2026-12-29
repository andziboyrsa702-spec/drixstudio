/**
 * DRIX STUDIO — 20 Exact Event Posters (21 to 40)
 * Preserves every exact dimension, typography, rotation, clip-path, -webkit-text-stroke,
 * writing-mode, color, and `data-picture-slot` drop zone verbatim.
 */

export type EventPosterFormat = "4:5" | "A3" | "16:9" | "9:16" | "1:1" | "Ticket";

export type EventPosterItem = {
  id: string;
  code: string;
  name: string;
  fullLabel: string;
  category: "Music & Nightlife" | "Celebrations" | "Community & Faith" | "Business & Sports" | "Stories";
  formatLabel: EventPosterFormat;
  width: number;
  height: number;
  background: string;
  innerHtml: string;
  photoSlotsCount: number;
};

export const EVENT_POSTERS_GOOGLE_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Anton&family=Bodoni+Moda:ital,wght@0,400;0,700;1,400&family=Montserrat:wght@400;700&family=Playfair+Display:ital,wght@0,600;1,600&family=Bebas+Neue&family=DM+Serif+Display:ital@0;1&family=Syne:wght@800&family=Italiana&family=Caveat&family=Archivo+Black&family=Archivo:wght@400;800&family=Cormorant+Garamond:ital,wght@0,600;1,500&display=swap";

export const EVENT_POSTERS_20: EventPosterItem[] = [
  {
    id: "ep-01-gala-dinner",
    code: "01",
    name: "Gala Dinner",
    fullLabel: "01. Gala Dinner",
    category: "Celebrations",
    formatLabel: "A3",
    width: 1240,
    height: 1754,
    background: "#0f1f1a",
    photoSlotsCount: 0,
    innerHtml: `<div style="position:absolute;left:60px;top:60px;width:1120px;height:1634px;box-sizing:border-box;background:transparent;border:2px solid #c8a96a"></div>
<div style="position:absolute;left:0px;top:200px;width:1240px;font-family:'Archivo',sans-serif;font-size:34px;line-height:1.05;color:#c8a96a;text-align:center;letter-spacing:8px">THE ANNUAL</div>
<div style="position:absolute;left:0px;top:300px;width:1240px;font-family:'Cormorant Garamond',sans-serif;font-size:210px;line-height:0.9;color:#f3ead8;text-align:center;font-style:italic">Gala<br>Dinner</div>
<div style="position:absolute;left:520px;top:760px;width:200px;height:2px;box-sizing:border-box;background:#c8a96a;"></div>
<div style="position:absolute;left:0px;top:830px;width:1240px;font-family:'Cormorant Garamond',sans-serif;font-size:48px;line-height:1.05;color:#f3ead8;text-align:center;">An evening in black tie</div>
<div style="position:absolute;left:0px;top:1020px;width:1240px;font-family:'Archivo',sans-serif;font-size:40px;line-height:1.05;color:#c8a96a;text-align:center;">SATURDAY · 13 MARCH 2027 · 18:30</div>
<div style="position:absolute;left:0px;top:1100px;width:1240px;font-family:'Archivo',sans-serif;font-size:34px;line-height:1.05;color:#f3ead8;text-align:center;">[Venue name and town]</div>
<div style="position:absolute;left:0px;top:1440px;width:1240px;font-family:'Archivo',sans-serif;font-size:30px;line-height:1.6;color:#f3ead8;text-align:center;">Tickets R[000] · Table of ten R[0 000]<br>RSVP [contact number]</div>`
  },
  {
    id: "ep-02-gala-portrait",
    code: "02",
    name: "Gala Portrait",
    fullLabel: "02. Gala Portrait",
    category: "Celebrations",
    formatLabel: "A3",
    width: 1240,
    height: 1754,
    background: "#efe9df",
    photoSlotsCount: 1,
    innerHtml: `<div data-picture-slot style="position:absolute;left:80px;top:80px;width:1080px;height:1050px;background:#6d5f52;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;overflow:hidden;">Guest of honour photo</div>
<div style="position:absolute;left:80px;top:1170px;width:1080px;font-family:'Playfair Display',sans-serif;font-size:150px;line-height:1.05;color:#3b0d16;text-align:left;">Night of Honour</div>
<div style="position:absolute;left:80px;top:1370px;width:600px;font-family:'Archivo',sans-serif;font-size:34px;line-height:1.4;color:#1d1a18;text-align:left;">Awards and fundraising dinner for [organisation]</div>
<div style="position:absolute;left:760px;top:1370px;width:400px;font-family:'Archivo',sans-serif;font-size:34px;line-height:1.5;color:#1d1a18;text-align:right;">24 April 2027<br>18:00<br>[Venue]</div>
<div style="position:absolute;left:80px;top:1560px;width:1080px;height:110px;box-sizing:border-box;background:#3b0d16;"></div>
<div style="position:absolute;left:80px;top:1595px;width:1080px;font-family:'Archivo',sans-serif;font-size:36px;line-height:1.05;color:#efe9df;text-align:center;">TICKETS R[000] · [Booking number]</div>`
  },
  {
    id: "ep-03-business-forum",
    code: "03",
    name: "Business Forum",
    fullLabel: "03. Business Forum",
    category: "Business & Sports",
    formatLabel: "A3",
    width: 1240,
    height: 1754,
    background: "#ffffff",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:0px;top:0px;width:1240px;height:760px;box-sizing:border-box;background:#0a2e5c;"></div>
<div style="position:absolute;left:80px;top:90px;width:1000px;font-family:'Archivo',sans-serif;font-size:30px;line-height:1.05;color:#ffffff;text-align:left;letter-spacing:8px">[ORGANISATION] PRESENTS</div>
<div style="position:absolute;left:80px;top:260px;width:1100px;font-family:'Archivo',sans-serif;font-size:170px;line-height:1.05;color:#ffffff;text-align:left;font-weight:800">Business<br>Forum 2027</div>
<div data-picture-slot style="position:absolute;left:640px;top:760px;width:600px;height:480px;background:#7d8ea6;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;overflow:hidden;">Venue photo</div>
<div style="position:absolute;left:0px;top:760px;width:640px;height:480px;box-sizing:border-box;background:#f2b705;"></div>
<div style="position:absolute;left:80px;top:830px;width:500px;font-family:'Archivo',sans-serif;font-size:44px;line-height:1.5;color:#0a2e5c;text-align:left;font-weight:800">19 May<br>08:00 – 16:00<br>[Venue]</div>
<div style="position:absolute;left:80px;top:1300px;width:1080px;height:2px;box-sizing:border-box;background:#0a2e5c;"></div>
<div style="position:absolute;left:80px;top:1325px;width:200px;font-family:'Archivo',sans-serif;font-size:38px;line-height:1.05;color:#0a2e5c;text-align:left;font-weight:800">09:00</div>
<div style="position:absolute;left:320px;top:1325px;width:840px;font-family:'Archivo',sans-serif;font-size:38px;line-height:1.05;color:#111111;text-align:left;">Growing a local business</div>
<div style="position:absolute;left:80px;top:1400px;width:1080px;height:2px;box-sizing:border-box;background:#0a2e5c;"></div>
<div style="position:absolute;left:80px;top:1425px;width:200px;font-family:'Archivo',sans-serif;font-size:38px;line-height:1.05;color:#0a2e5c;text-align:left;font-weight:800">11:30</div>
<div style="position:absolute;left:320px;top:1425px;width:840px;font-family:'Archivo',sans-serif;font-size:38px;line-height:1.05;color:#111111;text-align:left;">Funding and procurement</div>
<div style="position:absolute;left:80px;top:1500px;width:1080px;height:2px;box-sizing:border-box;background:#0a2e5c;"></div>
<div style="position:absolute;left:80px;top:1525px;width:200px;font-family:'Archivo',sans-serif;font-size:38px;line-height:1.05;color:#0a2e5c;text-align:left;font-weight:800">14:00</div>
<div style="position:absolute;left:320px;top:1525px;width:840px;font-family:'Archivo',sans-serif;font-size:38px;line-height:1.05;color:#111111;text-align:left;">Networking session</div>
<div style="position:absolute;left:80px;top:1660px;width:1080px;font-family:'Archivo',sans-serif;font-size:30px;line-height:1.05;color:#0a2e5c;text-align:left;">Register: [link or number]</div>`
  },
  {
    id: "ep-04-match-day",
    code: "04",
    name: "Match Day",
    fullLabel: "04. Match Day",
    category: "Business & Sports",
    formatLabel: "A3",
    width: 1240,
    height: 1754,
    background: "#0b0b0d",
    photoSlotsCount: 1,
    innerHtml: `<div data-picture-slot style="position:absolute;left:0px;top:0px;width:1240px;height:1150px;background:#2b3038;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;overflow:hidden;">Player cut-out or action photo</div>
<div style="position:absolute;left:0px;top:1040px;width:1240px;height:110px;box-sizing:border-box;background:#e4002b;"></div>
<div style="position:absolute;left:0px;top:1062px;width:1240px;font-family:'Anton',sans-serif;font-size:56px;line-height:1.05;color:#ffffff;text-align:center;letter-spacing:8px">MATCH DAY</div>
<div style="position:absolute;left:40px;top:1190px;width:1160px;font-family:'Anton',sans-serif;font-size:150px;line-height:1.05;color:#ffffff;text-align:center;">RIVERSIDE FC</div>
<div style="position:absolute;left:0px;top:1365px;width:1240px;font-family:'Anton',sans-serif;font-size:60px;line-height:1.05;color:#f2b705;text-align:center;">VS</div>
<div style="position:absolute;left:40px;top:1450px;width:1160px;font-family:'Anton',sans-serif;font-size:150px;line-height:1.05;color:#ffffff;text-align:center;">HIGHVELD CITY</div>
<div style="position:absolute;left:0px;top:1650px;width:1240px;font-family:'Archivo',sans-serif;font-size:36px;line-height:1.05;color:#ffffff;text-align:center;">SAT 6 FEB · 15:00 · [Stadium] · R[00]</div>`
  },
  {
    id: "ep-05-grand-opening",
    code: "05",
    name: "Grand Opening",
    fullLabel: "05. Grand Opening",
    category: "Business & Sports",
    formatLabel: "A3",
    width: 1240,
    height: 1754,
    background: "#c41e2a",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:70px;top:90px;width:1100px;font-family:'Anton',sans-serif;font-size:290px;line-height:1;color:#fff4e0;text-align:left;">GRAND<br>OPENING</div>
<div data-picture-slot style="position:absolute;left:70px;top:800px;width:1100px;height:600px;background:#7e1119;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;overflow:hidden;">Shop or team photo</div>
<div style="position:absolute;left:70px;top:1450px;width:700px;font-family:'Archivo',sans-serif;font-size:54px;line-height:1.3;color:#fff4e0;text-align:left;font-weight:800">Saturday 27 February<br>from 09:00</div>
<div style="position:absolute;left:70px;top:1620px;width:1100px;font-family:'Archivo',sans-serif;font-size:36px;line-height:1.05;color:#fff4e0;text-align:left;">[Business name] · [Address] · Opening specials</div>`
  },
  {
    id: "ep-06-heritage-festival",
    code: "06",
    name: "Heritage Festival",
    fullLabel: "06. Heritage Festival",
    category: "Community & Faith",
    formatLabel: "A3",
    width: 1240,
    height: 1754,
    background: "#f1e3c6",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:0px;top:0px;width:155px;height:150px;box-sizing:border-box;background:#b23a1e;"></div>
<div style="position:absolute;left:155px;top:0px;width:155px;height:150px;box-sizing:border-box;background:#e8a317;"></div>
<div style="position:absolute;left:310px;top:0px;width:155px;height:150px;box-sizing:border-box;background:#1f6f50;"></div>
<div style="position:absolute;left:465px;top:0px;width:155px;height:150px;box-sizing:border-box;background:#1d2b53;"></div>
<div style="position:absolute;left:620px;top:0px;width:155px;height:150px;box-sizing:border-box;background:#b23a1e;"></div>
<div style="position:absolute;left:775px;top:0px;width:155px;height:150px;box-sizing:border-box;background:#e8a317;"></div>
<div style="position:absolute;left:930px;top:0px;width:155px;height:150px;box-sizing:border-box;background:#1f6f50;"></div>
<div style="position:absolute;left:1085px;top:0px;width:155px;height:150px;box-sizing:border-box;background:#1d2b53;"></div>
<div style="position:absolute;left:80px;top:230px;width:1080px;font-family:'Anton',sans-serif;font-size:220px;line-height:1.05;color:#1d2b53;text-align:left;">HERITAGE<br>FESTIVAL</div>
<div data-picture-slot style="position:absolute;left:80px;top:740px;width:1080px;height:650px;background:#8a6d4b;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;overflow:hidden;">Performers photo</div>
<div style="position:absolute;left:80px;top:1440px;width:1080px;font-family:'Playfair Display',sans-serif;font-size:44px;line-height:1.05;color:#b23a1e;text-align:left;font-style:italic">Music · Food · Dance · Craft market</div>
<div style="position:absolute;left:80px;top:1540px;width:1080px;font-family:'Archivo',sans-serif;font-size:38px;line-height:1.05;color:#1d2b53;text-align:left;">24 September 2027 · 10:00 · [Grounds]</div>
<div style="position:absolute;left:80px;top:1630px;width:1080px;font-family:'Archivo',sans-serif;font-size:32px;line-height:1.05;color:#1d2b53;text-align:left;">Entry R[00] · Children free</div>`
  },
  {
    id: "ep-07-midnight-party",
    code: "07",
    name: "Midnight Party",
    fullLabel: "07. Midnight Party",
    category: "Music & Nightlife",
    formatLabel: "4:5",
    width: 1080,
    height: 1350,
    background: "#050507",
    photoSlotsCount: 1,
    innerHtml: `<div data-picture-slot style="position:absolute;left:0px;top:0px;width:1080px;height:1350px;background:#1c1a24;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;overflow:hidden;">Crowd or DJ photo</div>
<div style="position:absolute;left:0px;top:760px;width:1080px;height:590px;box-sizing:border-box;background:#050507;"></div>
<div style="position:absolute;left:60px;top:790px;width:960px;font-family:'Anton',sans-serif;font-size:200px;line-height:1.05;color:#ffffff;text-align:left;">MIDNIGHT</div>
<div style="position:absolute;left:60px;top:1000px;width:960px;font-family:'Playfair Display',sans-serif;font-size:90px;line-height:1.05;color:#d8b45a;text-align:left;font-style:italic">New Year’s Eve 2026</div>
<div style="position:absolute;left:60px;top:1130px;width:960px;height:2px;box-sizing:border-box;background:#d8b45a;"></div>
<div style="position:absolute;left:60px;top:1165px;width:560px;font-family:'Archivo',sans-serif;font-size:32px;line-height:1.5;color:#ffffff;text-align:left;">31 December · 21:00 till late<br>[Venue]</div>
<div style="position:absolute;left:640px;top:1165px;width:380px;font-family:'Archivo',sans-serif;font-size:40px;line-height:1.05;color:#d8b45a;text-align:right;font-weight:800">From R[00]</div>`
  },
  {
    id: "ep-08-all-white-party",
    code: "08",
    name: "All White Party",
    fullLabel: "08. All White Party",
    category: "Celebrations",
    formatLabel: "4:5",
    width: 1080,
    height: 1350,
    background: "#f7f6f2",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:0px;top:80px;width:1080px;font-family:'Archivo',sans-serif;font-size:30px;line-height:1.05;color:#111111;text-align:center;letter-spacing:8px">[HOST] INVITES YOU TO</div>
<div style="position:absolute;left:0px;top:170px;width:1080px;font-family:'Cormorant Garamond',sans-serif;font-size:230px;line-height:1.05;color:#111111;text-align:center;font-style:italic">All White</div>
<div data-picture-slot style="position:absolute;left:190px;top:450px;width:700px;height:620px;background:#b9b4aa;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;border-radius:350px 350px 0 0;overflow:hidden;">Venue photo</div>
<div style="position:absolute;left:0px;top:1110px;width:1080px;font-family:'Archivo',sans-serif;font-size:44px;line-height:1.05;color:#111111;text-align:center;">SUNDAY 10 JANUARY · 14:00</div>
<div style="position:absolute;left:0px;top:1200px;width:1080px;font-family:'Archivo',sans-serif;font-size:30px;line-height:1.05;color:#111111;text-align:center;">Dress code: white · Tickets R[00]</div>`
  },
  {
    id: "ep-09-live-jazz",
    code: "09",
    name: "Live Jazz",
    fullLabel: "09. Live Jazz",
    category: "Music & Nightlife",
    formatLabel: "4:5",
    width: 1080,
    height: 1350,
    background: "#14304a",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:540px;top:0px;width:540px;height:810px;box-sizing:border-box;background:#e2643c;"></div>
<div data-picture-slot style="position:absolute;left:540px;top:810px;width:540px;height:540px;background:#8aa0b3;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;overflow:hidden;">Artist photo</div>
<div style="position:absolute;left:0px;top:810px;width:540px;height:540px;box-sizing:border-box;background:#efe3cc;"></div>
<div style="position:absolute;left:60px;top:90px;width:960px;font-family:'Playfair Display',sans-serif;font-size:200px;line-height:1;color:#efe3cc;text-align:left;font-style:italic">Sunday<br>Jazz</div>
<div style="position:absolute;left:60px;top:880px;width:440px;font-family:'Archivo',sans-serif;font-size:40px;line-height:1.7;color:#14304a;text-align:left;font-weight:800">[Artist one]<br>[Artist two]<br>[Artist three]</div>
<div style="position:absolute;left:60px;top:1190px;width:440px;font-family:'Archivo',sans-serif;font-size:30px;line-height:1.05;color:#14304a;text-align:left;">7 Feb · 15:00 · [Venue]</div>`
  },
  {
    id: "ep-10-youth-conference",
    code: "10",
    name: "Youth Conference",
    fullLabel: "10. Youth Conference",
    category: "Community & Faith",
    formatLabel: "4:5",
    width: 1080,
    height: 1350,
    background: "#d6ff3f",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:50px;top:50px;width:1000px;font-family:'Anton',sans-serif;font-size:280px;line-height:0.95;color:#13102b;text-align:left;">RISE<br>UP</div>
<div data-picture-slot style="position:absolute;left:420px;top:330px;width:610px;height:720px;background:#5b4bd6;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;overflow:hidden;">Speaker photo</div>
<div style="position:absolute;left:50px;top:720px;width:360px;font-family:'Archivo',sans-serif;font-size:40px;line-height:1.25;color:#13102b;text-align:left;font-weight:800">Youth<br>Conference<br>2027</div>
<div style="position:absolute;left:0px;top:1100px;width:1080px;height:250px;box-sizing:border-box;background:#13102b;"></div>
<div style="position:absolute;left:50px;top:1140px;width:980px;font-family:'Archivo',sans-serif;font-size:44px;line-height:1.05;color:#d6ff3f;text-align:left;font-weight:800">3 April · 09:00 · [Church or hall]</div>
<div style="position:absolute;left:50px;top:1230px;width:980px;font-family:'Archivo',sans-serif;font-size:32px;line-height:1.05;color:#ffffff;text-align:left;">Free entry · Register at [link]</div>`
  },
  {
    id: "ep-11-sunday-service",
    code: "11",
    name: "Sunday Service",
    fullLabel: "11. Sunday Service",
    category: "Community & Faith",
    formatLabel: "4:5",
    width: 1080,
    height: 1350,
    background: "#eee6d8",
    photoSlotsCount: 1,
    innerHtml: `<div data-picture-slot style="position:absolute;left:0px;top:0px;width:1080px;height:850px;background:#7b6a58;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;overflow:hidden;">Pastor or congregation photo</div>
<div style="position:absolute;left:70px;top:900px;width:940px;font-family:'Cormorant Garamond',sans-serif;font-size:140px;line-height:1.05;color:#4a1520;text-align:left;font-style:italic">Come as you are</div>
<div style="position:absolute;left:70px;top:1075px;width:120px;height:4px;box-sizing:border-box;background:#a8842c;"></div>
<div style="position:absolute;left:70px;top:1120px;width:940px;font-family:'Archivo',sans-serif;font-size:36px;line-height:1.6;color:#201a17;text-align:left;">Sundays · 09:30<br>[Church name] · [Address]</div>`
  },
  {
    id: "ep-12-food-market",
    code: "12",
    name: "Food Market",
    fullLabel: "12. Food Market",
    category: "Community & Faith",
    formatLabel: "4:5",
    width: 1080,
    height: 1350,
    background: "#1f5c43",
    photoSlotsCount: 3,
    innerHtml: `<div style="position:absolute;left:60px;top:60px;width:960px;font-family:'Anton',sans-serif;font-size:170px;line-height:1.05;color:#f6ecd2;text-align:left;">NIGHT<br>MARKET</div>
<div data-picture-slot style="position:absolute;left:60px;top:470px;width:470px;height:400px;background:#8fae84;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;overflow:hidden;">Food</div>
<div data-picture-slot style="position:absolute;left:550px;top:470px;width:470px;height:400px;background:#c78d4a;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;overflow:hidden;">Stalls</div>
<div data-picture-slot style="position:absolute;left:60px;top:890px;width:960px;height:260px;background:#46735c;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;overflow:hidden;">Crowd</div>
<div style="position:absolute;left:60px;top:1190px;width:960px;font-family:'Archivo',sans-serif;font-size:42px;line-height:1.05;color:#f6ecd2;text-align:left;font-weight:800">Every last Friday · 17:00 – 22:00</div>
<div style="position:absolute;left:60px;top:1260px;width:960px;font-family:'Archivo',sans-serif;font-size:30px;line-height:1.05;color:#f6ecd2;text-align:left;">[Location] · Free parking</div>`
  },
  {
    id: "ep-13-ticket-release",
    code: "13",
    name: "Ticket Release",
    fullLabel: "13. Ticket Release",
    category: "Business & Sports",
    formatLabel: "4:5",
    width: 1080,
    height: 1350,
    background: "#ff5a1f",
    photoSlotsCount: 0,
    innerHtml: `<div style="position:absolute;left:60px;top:70px;width:960px;font-family:'Archivo',sans-serif;font-size:36px;line-height:1.05;color:#111111;text-align:left;letter-spacing:8px">[EVENT NAME]</div>
<div style="position:absolute;left:60px;top:160px;width:960px;font-family:'Anton',sans-serif;font-size:240px;line-height:1.05;color:#111111;text-align:left;">TICKETS<br>ON SALE</div>
<div style="position:absolute;left:60px;top:720px;width:960px;height:160px;box-sizing:border-box;background:#fff6ec;border-radius:20px"></div>
<div style="position:absolute;left:760px;top:720px;width:4px;height:160px;box-sizing:border-box;background:#ff5a1f;"></div>
<div style="position:absolute;left:100px;top:770px;width:600px;font-family:'Anton',sans-serif;font-size:56px;line-height:1.05;color:#111111;text-align:left;">EARLY BIRD</div>
<div style="position:absolute;left:780px;top:770px;width:220px;font-family:'Anton',sans-serif;font-size:54px;line-height:1.05;color:#111111;text-align:center;">R[00]</div>
<div style="position:absolute;left:60px;top:900px;width:960px;height:160px;box-sizing:border-box;background:#fff6ec;border-radius:20px"></div>
<div style="position:absolute;left:760px;top:900px;width:4px;height:160px;box-sizing:border-box;background:#ff5a1f;"></div>
<div style="position:absolute;left:100px;top:950px;width:600px;font-family:'Anton',sans-serif;font-size:56px;line-height:1.05;color:#111111;text-align:left;">GENERAL</div>
<div style="position:absolute;left:780px;top:950px;width:220px;font-family:'Anton',sans-serif;font-size:54px;line-height:1.05;color:#111111;text-align:center;">R[00]</div>
<div style="position:absolute;left:60px;top:1080px;width:960px;height:160px;box-sizing:border-box;background:#fff6ec;border-radius:20px"></div>
<div style="position:absolute;left:760px;top:1080px;width:4px;height:160px;box-sizing:border-box;background:#ff5a1f;"></div>
<div style="position:absolute;left:100px;top:1130px;width:600px;font-family:'Anton',sans-serif;font-size:56px;line-height:1.05;color:#111111;text-align:left;">VIP</div>
<div style="position:absolute;left:780px;top:1130px;width:220px;font-family:'Anton',sans-serif;font-size:54px;line-height:1.05;color:#111111;text-align:center;">R[000]</div>
<div style="position:absolute;left:60px;top:1280px;width:960px;font-family:'Archivo',sans-serif;font-size:30px;line-height:1.05;color:#111111;text-align:left;font-weight:800">Book: [link or number]</div>`
  },
  {
    id: "ep-14-event-ticket",
    code: "14",
    name: "Event Ticket",
    fullLabel: "14. Event Ticket",
    category: "Business & Sports",
    formatLabel: "Ticket",
    width: 1600,
    height: 640,
    background: "#16121f",
    photoSlotsCount: 1,
    innerHtml: `<div data-picture-slot style="position:absolute;left:0px;top:0px;width:460px;height:640px;background:#43375c;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;overflow:hidden;">Artist</div>
<div style="position:absolute;left:520px;top:70px;width:700px;font-family:'Archivo',sans-serif;font-size:28px;line-height:1.05;color:#e7b84b;text-align:left;letter-spacing:8px">ADMIT ONE · [TIER]</div>
<div style="position:absolute;left:520px;top:160px;width:720px;font-family:'Anton',sans-serif;font-size:120px;line-height:1.05;color:#ffffff;text-align:left;">SUMMER<br>SOUNDS</div>
<div style="position:absolute;left:520px;top:460px;width:700px;font-family:'Archivo',sans-serif;font-size:34px;line-height:1.6;color:#ffffff;text-align:left;">20 March 2027 · Doors 17:00<br>[Venue]</div>
<div style="position:absolute;left:1260px;top:0px;width:340px;height:640px;box-sizing:border-box;background:#e7b84b;"></div>
<div style="position:absolute;left:1258px;top:0px;width:4px;height:640px;box-sizing:border-box;background:transparent;border-left:4px dashed #16121f"></div>
<div style="position:absolute;left:1260px;top:150px;width:340px;font-family:'Anton',sans-serif;font-size:90px;line-height:1.05;color:#16121f;text-align:center;">R[000]</div>
<div style="position:absolute;left:1260px;top:360px;width:340px;font-family:'Archivo',sans-serif;font-size:28px;line-height:1.8;color:#16121f;text-align:center;">No. [0000]<br>Keep this stub</div>`
  },
  {
    id: "ep-15-story-countdown",
    code: "15",
    name: "Story Countdown",
    fullLabel: "15. Story Countdown",
    category: "Stories",
    formatLabel: "9:16",
    width: 1080,
    height: 1920,
    background: "#101010",
    photoSlotsCount: 1,
    innerHtml: `<div data-picture-slot style="position:absolute;left:0px;top:0px;width:1080px;height:1920px;background:#2d2a27;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;overflow:hidden;">Full-screen photo</div>
<div style="position:absolute;left:70px;top:1180px;width:940px;height:520px;box-sizing:border-box;background:#f4f0e8;"></div>
<div style="position:absolute;left:120px;top:1230px;width:840px;font-family:'Archivo',sans-serif;font-size:34px;line-height:1.05;color:#101010;text-align:left;letter-spacing:8px">COUNTING DOWN</div>
<div style="position:absolute;left:120px;top:1300px;width:840px;font-family:'Anton',sans-serif;font-size:260px;line-height:1.05;color:#101010;text-align:left;">07</div>
<div style="position:absolute;left:520px;top:1440px;width:440px;font-family:'Playfair Display',sans-serif;font-size:60px;line-height:1.05;color:#101010;text-align:left;font-style:italic">days to go</div>
<div style="position:absolute;left:120px;top:1610px;width:840px;font-family:'Archivo',sans-serif;font-size:34px;line-height:1.05;color:#101010;text-align:left;">[Event] · [Date] · [Venue]</div>`
  },
  {
    id: "ep-16-story-lineup",
    code: "16",
    name: "Story Lineup",
    fullLabel: "16. Story Lineup",
    category: "Stories",
    formatLabel: "9:16",
    width: 1080,
    height: 1920,
    background: "#3b1f8f",
    photoSlotsCount: 0,
    innerHtml: `<div style="position:absolute;left:0px;top:200px;width:1080px;font-family:'Anton',sans-serif;font-size:210px;line-height:1.05;color:#ffd23f;text-align:center;">LINE UP</div>
<div style="position:absolute;left:0px;top:540px;width:1080px;font-family:'Anton',sans-serif;font-size:110px;line-height:1.05;color:#ffffff;text-align:center;">[HEADLINE ACT]</div>
<div style="position:absolute;left:0px;top:690px;width:1080px;font-family:'Anton',sans-serif;font-size:90px;line-height:1.05;color:#ffffff;text-align:center;">[SECOND ACT]</div>
<div style="position:absolute;left:0px;top:840px;width:1080px;font-family:'Anton',sans-serif;font-size:90px;line-height:1.05;color:#ffffff;text-align:center;">[THIRD ACT]</div>
<div style="position:absolute;left:0px;top:990px;width:1080px;font-family:'Anton',sans-serif;font-size:70px;line-height:1.05;color:#ffffff;text-align:center;">[DJ NAME]</div>
<div style="position:absolute;left:0px;top:1140px;width:1080px;font-family:'Anton',sans-serif;font-size:70px;line-height:1.05;color:#ffffff;text-align:center;">[DJ NAME]</div>
<div style="position:absolute;left:0px;top:1290px;width:1080px;font-family:'Anton',sans-serif;font-size:70px;line-height:1.05;color:#ffffff;text-align:center;">[MC NAME]</div>
<div style="position:absolute;left:240px;top:1530px;width:600px;height:4px;box-sizing:border-box;background:#ffd23f;"></div>
<div style="position:absolute;left:0px;top:1580px;width:1080px;font-family:'Archivo',sans-serif;font-size:44px;line-height:1.05;color:#ffd23f;text-align:center;font-weight:800">15 MAY · [VENUE]</div>`
  },
  {
    id: "ep-17-story-dinner",
    code: "17",
    name: "Story Dinner",
    fullLabel: "17. Story Dinner",
    category: "Stories",
    formatLabel: "9:16",
    width: 1080,
    height: 1920,
    background: "#5a1224",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:0px;top:240px;width:1080px;font-family:'Archivo',sans-serif;font-size:32px;line-height:1.05;color:#e9cfa0;text-align:center;letter-spacing:8px">YOU ARE INVITED</div>
<div style="position:absolute;left:0px;top:340px;width:1080px;font-family:'Playfair Display',sans-serif;font-size:170px;line-height:1.05;color:#f8ecd8;text-align:center;font-style:italic">Grand<br>Dinner</div>
<div data-picture-slot style="position:absolute;left:240px;top:780px;width:600px;height:600px;background:#8a3a4c;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;border-radius:300px;overflow:hidden;">Photo</div>
<div style="position:absolute;left:0px;top:1450px;width:1080px;font-family:'Cormorant Garamond',sans-serif;font-size:46px;line-height:1.5;color:#f8ecd8;text-align:center;">Friday 11 June · 19:00<br>[Venue]</div>
<div style="position:absolute;left:0px;top:1660px;width:1080px;font-family:'Archivo',sans-serif;font-size:32px;line-height:1.05;color:#e9cfa0;text-align:center;">RSVP [number] · R[000] per person</div>`
  },
  {
    id: "ep-18-story-fun-run",
    code: "18",
    name: "Story Fun Run",
    fullLabel: "18. Story Fun Run",
    category: "Stories",
    formatLabel: "9:16",
    width: 1080,
    height: 1920,
    background: "#f2f2ee",
    photoSlotsCount: 1,
    innerHtml: `<div data-picture-slot style="position:absolute;left:0px;top:0px;width:1080px;height:1080px;background:#5a7d8c;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;overflow:hidden;">Runners photo</div>
<div style="position:absolute;left:0px;top:1080px;width:1080px;height:30px;box-sizing:border-box;background:#ff3d2e;"></div>
<div style="position:absolute;left:70px;top:1160px;width:940px;font-family:'Anton',sans-serif;font-size:260px;line-height:1;color:#111111;text-align:left;">FUN<br>RUN</div>
<div style="position:absolute;left:560px;top:1230px;width:450px;font-family:'Anton',sans-serif;font-size:90px;line-height:1.05;color:#ff3d2e;text-align:right;">5 km<br>10 km</div>
<div style="position:absolute;left:70px;top:1760px;width:940px;font-family:'Archivo',sans-serif;font-size:34px;line-height:1.05;color:#111111;text-align:left;font-weight:800">7 August · 07:00 · [School or park] · R[00]</div>`
  },
  {
    id: "ep-19-story-graduation",
    code: "19",
    name: "Story Graduation",
    fullLabel: "19. Story Graduation",
    category: "Stories",
    formatLabel: "9:16",
    width: 1080,
    height: 1920,
    background: "#0c1b33",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:60px;top:60px;width:960px;height:1800px;box-sizing:border-box;background:transparent;border:3px solid #d9b25f"></div>
<div data-picture-slot style="position:absolute;left:140px;top:160px;width:800px;height:900px;background:#425474;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;overflow:hidden;">Graduate photo</div>
<div style="position:absolute;left:0px;top:1140px;width:1080px;font-family:'Archivo',sans-serif;font-size:34px;line-height:1.05;color:#d9b25f;text-align:center;letter-spacing:8px">CONGRATULATIONS</div>
<div style="position:absolute;left:0px;top:1230px;width:1080px;font-family:'Playfair Display',sans-serif;font-size:130px;line-height:1.05;color:#ffffff;text-align:center;">[Full Name]</div>
<div style="position:absolute;left:0px;top:1420px;width:1080px;font-family:'Cormorant Garamond',sans-serif;font-size:48px;line-height:1.05;color:#ffffff;text-align:center;font-style:italic">Class of 2026</div>
<div style="position:absolute;left:0px;top:1640px;width:1080px;font-family:'Archivo',sans-serif;font-size:32px;line-height:1.05;color:#d9b25f;text-align:center;">[School or university]</div>`
  },
  {
    id: "ep-20-story-worship-night",
    code: "20",
    name: "Story Worship Night",
    fullLabel: "20. Story Worship Night",
    category: "Stories",
    formatLabel: "9:16",
    width: 1080,
    height: 1920,
    background: "#1b1030",
    photoSlotsCount: 1,
    innerHtml: `<div data-picture-slot style="position:absolute;left:0px;top:0px;width:1080px;height:1200px;background:#3d2b5e;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;overflow:hidden;">Worship team photo</div>
<div style="position:absolute;left:0px;top:1200px;width:1080px;height:720px;box-sizing:border-box;background:#1b1030;"></div>
<div style="position:absolute;left:70px;top:1250px;width:940px;font-family:'Cormorant Garamond',sans-serif;font-size:190px;line-height:0.95;color:#f4e9d0;text-align:left;font-style:italic">Night of<br>Worship</div>
<div style="position:absolute;left:70px;top:1680px;width:160px;height:4px;box-sizing:border-box;background:#c9a24b;"></div>
<div style="position:absolute;left:70px;top:1720px;width:940px;font-family:'Archivo',sans-serif;font-size:40px;line-height:1.5;color:#c9a24b;text-align:left;">Friday 26 March · 19:00<br>[Church name] · All welcome</div>`
  },
  {
    id: "ep-21-amapiano-night",
    code: "21",
    name: "Amapiano Night",
    fullLabel: "21. Amapiano Night",
    category: "Music & Nightlife",
    formatLabel: "4:5",
    width: 1080,
    height: 1350,
    background: "#3414a8",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:40px;top:60px;width:1000px;font-family:'Bebas Neue',sans-serif;font-size:230px;line-height:1.05;color:transparent;text-align:center;-webkit-text-stroke:3px #c8ff2e;">AMAPIANO</div>
<div style="position:absolute;left:40px;top:260px;width:1000px;font-family:'Bebas Neue',sans-serif;font-size:230px;line-height:1.05;color:#c8ff2e;text-align:center;-webkit-text-stroke:0px #c8ff2e;">AMAPIANO</div>
<div style="position:absolute;left:40px;top:460px;width:1000px;font-family:'Bebas Neue',sans-serif;font-size:230px;line-height:1.05;color:transparent;text-align:center;-webkit-text-stroke:3px #c8ff2e;">AMAPIANO</div>
<div data-picture-slot style="position:absolute;left:240px;top:480px;width:600px;height:620px;background:#6a46e0;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;transform:rotate(-4deg);overflow:hidden;">DJ photo</div>
<div style="position:absolute;left:0px;top:1110px;width:1080px;height:240px;box-sizing:border-box;background:#c8ff2e;"></div>
<div style="position:absolute;left:60px;top:1150px;width:960px;font-family:'Archivo Black',sans-serif;font-size:60px;line-height:1.4;color:#16083f;text-align:left;">SAT 16 JAN · 18:00<br>[Venue] · R[00]</div>`
  },
  {
    id: "ep-22-wedding-invite",
    code: "22",
    name: "Wedding Invite",
    fullLabel: "22. Wedding Invite",
    category: "Celebrations",
    formatLabel: "A3",
    width: 1240,
    height: 1754,
    background: "#f6f1ea",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:170px;top:90px;width:900px;height:1200px;box-sizing:border-box;background:#d8c7b0;border-radius:450px 450px 0 0"></div>
<div data-picture-slot style="position:absolute;left:200px;top:120px;width:840px;height:1140px;background:#a8927a;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;border-radius:420px 420px 0 0;overflow:hidden;">Couple photo</div>
<div style="position:absolute;left:0px;top:1340px;width:1240px;font-family:'Italiana',sans-serif;font-size:150px;line-height:1.05;color:#3f2f25;text-align:center;">[Name] &amp; [Name]</div>
<div style="position:absolute;left:0px;top:1540px;width:1240px;font-family:'Archivo',sans-serif;font-size:30px;line-height:1.05;color:#7a5c48;text-align:center;letter-spacing:8px">ARE GETTING MARRIED</div>
<div style="position:absolute;left:0px;top:1620px;width:1240px;font-family:'Cormorant Garamond',sans-serif;font-size:44px;line-height:1.05;color:#3f2f25;text-align:center;font-style:italic">8 May 2027 · [Venue]</div>`
  },
  {
    id: "ep-23-comedy-night",
    code: "23",
    name: "Comedy Night",
    fullLabel: "23. Comedy Night",
    category: "Music & Nightlife",
    formatLabel: "4:5",
    width: 1080,
    height: 1350,
    background: "#ffcc00",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:-150px;top:380px;width:900px;height:900px;box-sizing:border-box;background:#111111;border-radius:50%;"></div>
<div data-picture-slot style="position:absolute;left:30px;top:560px;width:540px;height:790px;background:#6b6253;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;overflow:hidden;">Comedian cut-out</div>
<div style="position:absolute;left:60px;top:50px;width:960px;font-family:'Bebas Neue',sans-serif;font-size:250px;line-height:0.95;color:#111111;text-align:left;">LAUGH<br>OUT LOUD</div>
<div style="position:absolute;left:650px;top:620px;width:370px;height:370px;box-sizing:border-box;background:#e8322d;border-radius:50%;transform:rotate(10deg);"></div>
<div style="position:absolute;left:650px;top:740px;width:370px;font-family:'Archivo Black',sans-serif;font-size:60px;line-height:1.05;color:#fff;text-align:center;transform:rotate(10deg);">R[00]<br>ONLY</div>
<div style="position:absolute;left:640px;top:1080px;width:390px;font-family:'Archivo',sans-serif;font-size:40px;line-height:1.4;color:#111111;text-align:left;font-weight:800">Fri 29 Jan<br>19:30<br>[Venue]</div>`
  },
  {
    id: "ep-24-gospel-concert",
    code: "24",
    name: "Gospel Concert",
    fullLabel: "24. Gospel Concert",
    category: "Community & Faith",
    formatLabel: "A3",
    width: 1240,
    height: 1754,
    background: "#12061f",
    photoSlotsCount: 1,
    innerHtml: `<div data-picture-slot style="position:absolute;left:0px;top:0px;width:1240px;height:1754px;background:#2c1a45;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;overflow:hidden;">Choir photo</div>
<div style="position:absolute;left:0px;top:0px;width:1240px;height:520px;box-sizing:border-box;background:#12061fd9;"></div>
<div style="position:absolute;left:0px;top:1180px;width:1240px;height:574px;box-sizing:border-box;background:#12061fee;"></div>
<div style="position:absolute;left:0px;top:100px;width:1240px;font-family:'DM Serif Display',sans-serif;font-size:240px;line-height:1.05;color:#f5cf6a;text-align:center;font-style:italic">Praise</div>
<div style="position:absolute;left:0px;top:360px;width:1240px;font-family:'Archivo',sans-serif;font-size:60px;line-height:1.05;color:#fff;text-align:center;letter-spacing:22px">LIVE RECORDING</div>
<div style="position:absolute;left:80px;top:1260px;width:1080px;font-family:'DM Serif Display',sans-serif;font-size:90px;line-height:1.05;color:#fff;text-align:center;">[Lead artist]</div>
<div style="position:absolute;left:80px;top:1400px;width:1080px;font-family:'Cormorant Garamond',sans-serif;font-size:44px;line-height:1.05;color:#f5cf6a;text-align:center;font-style:italic">with [guest choirs]</div>
<div style="position:absolute;left:420px;top:1500px;width:400px;height:2px;box-sizing:border-box;background:#f5cf6a;"></div>
<div style="position:absolute;left:80px;top:1550px;width:1080px;font-family:'Archivo',sans-serif;font-size:38px;line-height:1.7;color:#fff;text-align:center;">28 March · 15:00 · [Arena]<br>Tickets R[000]</div>`
  },
  {
    id: "ep-25-golf-day",
    code: "25",
    name: "Golf Day",
    fullLabel: "25. Golf Day",
    category: "Business & Sports",
    formatLabel: "A3",
    width: 1240,
    height: 1754,
    background: "#0e4a33",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:620px;top:0px;width:620px;height:1754px;box-sizing:border-box;background:#efe8d6;"></div>
<div data-picture-slot style="position:absolute;left:620px;top:200px;width:540px;height:1100px;background:#5f8a6f;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;overflow:hidden;">Golfer photo</div>
<div style="position:absolute;left:70px;top:160px;width:540px;font-family:'DM Serif Display',sans-serif;font-size:170px;line-height:1.05;color:#efe8d6;text-align:left;">Corporate<br>Golf<br>Day</div>
<div style="position:absolute;left:90px;top:900px;width:420px;height:420px;box-sizing:border-box;background:#efe8d6;border-radius:50%;"></div>
<div style="position:absolute;left:90px;top:1030px;width:420px;font-family:'DM Serif Display',sans-serif;font-size:100px;line-height:1.05;color:#0e4a33;text-align:center;">12.03<br>2027</div>
<div style="position:absolute;left:70px;top:1470px;width:500px;font-family:'Archivo',sans-serif;font-size:38px;line-height:1.7;color:#efe8d6;text-align:left;">[Golf estate]<br>Four-ball R[0 000]<br>Shotgun start 11:00</div>
<div style="position:absolute;left:690px;top:1480px;width:480px;font-family:'Cormorant Garamond',sans-serif;font-size:38px;line-height:1.3;color:#0e4a33;text-align:left;font-style:italic">Hosted by [Company] in aid of [cause]</div>`
  },
  {
    id: "ep-26-birthday-bash",
    code: "26",
    name: "Birthday Bash",
    fullLabel: "26. Birthday Bash",
    category: "Celebrations",
    formatLabel: "4:5",
    width: 1080,
    height: 1350,
    background: "#ff8fb1",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:-80px;top:-60px;width:320px;height:320px;box-sizing:border-box;background:#ffd23f;border-radius:50%;"></div>
<div style="position:absolute;left:850px;top:120px;width:200px;height:200px;box-sizing:border-box;background:#3a86ff;border-radius:50%;"></div>
<div style="position:absolute;left:880px;top:1100px;width:320px;height:320px;box-sizing:border-box;background:#ffd23f;border-radius:50%;"></div>
<div style="position:absolute;left:40px;top:1000px;width:150px;height:150px;box-sizing:border-box;background:#3a86ff;border-radius:50%;"></div>
<div data-picture-slot style="position:absolute;left:250px;top:250px;width:580px;height:580px;background:#c9597c;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;border-radius:50%;border:18px solid #fff;overflow:hidden;">Birthday photo</div>
<div style="position:absolute;left:0px;top:80px;width:1080px;font-family:'Caveat',sans-serif;font-size:90px;line-height:1.05;color:#3b0a2a;text-align:center;">You’re invited to</div>
<div style="position:absolute;left:0px;top:860px;width:1080px;font-family:'Bebas Neue',sans-serif;font-size:220px;line-height:1.05;color:#fff;text-align:center;">[NAME]’S 30TH</div>
<div style="position:absolute;left:0px;top:1120px;width:1080px;font-family:'Archivo',sans-serif;font-size:44px;line-height:1.5;color:#3b0a2a;text-align:center;font-weight:800">Sat 20 Feb · 14:00<br>[Address] · RSVP [number]</div>`
  },
  {
    id: "ep-27-art-exhibition",
    code: "27",
    name: "Art Exhibition",
    fullLabel: "27. Art Exhibition",
    category: "Community & Faith",
    formatLabel: "A3",
    width: 1240,
    height: 1754,
    background: "#e8e6e1",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:80px;top:80px;width:520px;height:720px;box-sizing:border-box;background:#d33f2a;"></div>
<div style="position:absolute;left:640px;top:80px;width:520px;height:340px;box-sizing:border-box;background:#1f3c88;"></div>
<div data-picture-slot style="position:absolute;left:640px;top:460px;width:520px;height:900px;background:#8d8a84;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;overflow:hidden;">Artwork</div>
<div style="position:absolute;left:80px;top:840px;width:520px;height:520px;box-sizing:border-box;background:#f0b429;border-radius:50%;"></div>
<div style="position:absolute;left:80px;top:1430px;width:1080px;font-family:'Syne',sans-serif;font-size:128px;line-height:1.05;color:#111;text-align:left;font-weight:800">FORM/COLOUR</div>
<div style="position:absolute;left:80px;top:1620px;width:1080px;font-family:'Archivo',sans-serif;font-size:34px;line-height:1.05;color:#111;text-align:left;">[Gallery] · 5 – 26 June 2027 · Free entry</div>`
  },
  {
    id: "ep-28-product-launch",
    code: "28",
    name: "Product Launch",
    fullLabel: "28. Product Launch",
    category: "Business & Sports",
    formatLabel: "4:5",
    width: 1080,
    height: 1350,
    background: "#000000",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:20px;top:100px;width:1040px;height:1040px;box-sizing:border-box;background:transparent;border-radius:50%;border:2px solid rgba(120,170,255,0.15)"></div>
<div style="position:absolute;left:120px;top:200px;width:840px;height:840px;box-sizing:border-box;background:transparent;border-radius:50%;border:2px solid rgba(120,170,255,0.3)"></div>
<div style="position:absolute;left:220px;top:300px;width:640px;height:640px;box-sizing:border-box;background:transparent;border-radius:50%;border:2px solid rgba(120,170,255,0.55)"></div>
<div data-picture-slot style="position:absolute;left:340px;top:320px;width:400px;height:600px;background:#1c2233;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;border-radius:40px;overflow:hidden;">Product shot</div>
<div style="position:absolute;left:0px;top:90px;width:1080px;font-family:'Archivo',sans-serif;font-size:32px;line-height:1.05;color:#8fb4ff;text-align:center;letter-spacing:18px">INTRODUCING</div>
<div style="position:absolute;left:0px;top:990px;width:1080px;font-family:'Syne',sans-serif;font-size:150px;line-height:1.05;color:#fff;text-align:center;font-weight:800">[Product]</div>
<div style="position:absolute;left:0px;top:1180px;width:1080px;font-family:'Archivo',sans-serif;font-size:36px;line-height:1.05;color:#aab4c8;text-align:center;">Live reveal · 4 March · 10:00</div>`
  },
  {
    id: "ep-29-career-expo",
    code: "29",
    name: "Career Expo",
    fullLabel: "29. Career Expo",
    category: "Business & Sports",
    formatLabel: "A3",
    width: 1240,
    height: 1754,
    background: "#ff6b35",
    photoSlotsCount: 0,
    innerHtml: `<div style="position:absolute;left:70px;top:80px;width:1100px;font-family:'Archivo Black',sans-serif;font-size:200px;line-height:1;color:#101828;text-align:left;">CAREER<br>EXPO</div>
<div style="position:absolute;left:70px;top:640px;width:540px;height:300px;box-sizing:border-box;background:#fff;"></div>
<div style="position:absolute;left:110px;top:690px;width:470px;font-family:'Archivo Black',sans-serif;font-size:54px;line-height:1.05;color:#101828;text-align:left;">50+<br>[exhibitors]</div>
<div style="position:absolute;left:630px;top:640px;width:540px;height:300px;box-sizing:border-box;background:#ffd166;"></div>
<div style="position:absolute;left:670px;top:690px;width:470px;font-family:'Archivo Black',sans-serif;font-size:54px;line-height:1.05;color:#101828;text-align:left;">Bursaries</div>
<div style="position:absolute;left:70px;top:970px;width:540px;height:300px;box-sizing:border-box;background:#9ee6cf;"></div>
<div style="position:absolute;left:110px;top:1020px;width:470px;font-family:'Archivo Black',sans-serif;font-size:54px;line-height:1.05;color:#101828;text-align:left;">CV<br>clinic</div>
<div style="position:absolute;left:630px;top:970px;width:540px;height:300px;box-sizing:border-box;background:#fff;"></div>
<div style="position:absolute;left:670px;top:1020px;width:470px;font-family:'Archivo Black',sans-serif;font-size:54px;line-height:1.05;color:#101828;text-align:left;">Free<br>entry</div>
<div style="position:absolute;left:70px;top:1420px;width:1100px;font-family:'Archivo',sans-serif;font-size:60px;line-height:1.5;color:#fff;text-align:left;font-weight:800">22 April 2027<br>09:00 – 15:00 · [Campus hall]</div>`
  },
  {
    id: "ep-30-family-picnic",
    code: "30",
    name: "Family Picnic",
    fullLabel: "30. Family Picnic",
    category: "Community & Faith",
    formatLabel: "4:5",
    width: 1080,
    height: 1350,
    background: "#bfe3ff",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:760px;top:70px;width:240px;height:240px;box-sizing:border-box;background:#ffd23f;border-radius:50%;"></div>
<div style="position:absolute;left:-200px;top:780px;width:900px;height:700px;box-sizing:border-box;background:#5fae5a;border-radius:50%;"></div>
<div style="position:absolute;left:400px;top:840px;width:900px;height:700px;box-sizing:border-box;background:#3f8f4a;border-radius:50%;"></div>
<div style="position:absolute;left:60px;top:120px;width:800px;font-family:'DM Serif Display',sans-serif;font-size:190px;line-height:1;color:#14361f;text-align:left;">Family<br>Picnic</div>
<div data-picture-slot style="position:absolute;left:120px;top:580px;width:840px;height:480px;background:#7fa37a;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;border:16px solid #fff;transform:rotate(-3deg);overflow:hidden;">Family photo</div>
<div style="position:absolute;left:60px;top:1150px;width:960px;font-family:'Archivo',sans-serif;font-size:50px;line-height:1.4;color:#fff;text-align:center;font-weight:800">6 March · 10:00 · [Park]<br>Bring a blanket and a basket</div>`
  },
  {
    id: "ep-31-car-show",
    code: "31",
    name: "Car Show",
    fullLabel: "31. Car Show",
    category: "Business & Sports",
    formatLabel: "16:9",
    width: 1600,
    height: 900,
    background: "#0a0a0a",
    photoSlotsCount: 1,
    innerHtml: `<div data-picture-slot style="position:absolute;left:500px;top:0px;width:1100px;height:900px;background:#33363d;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;clip-path:polygon(22% 0,100% 0,100% 100%,0 100%);overflow:hidden;">Car photo</div>
<div style="position:absolute;left:0px;top:720px;width:900px;height:14px;box-sizing:border-box;background:#ff2a2a;transform:skewX(-20deg)"></div>
<div style="position:absolute;left:60px;top:80px;width:900px;font-family:'Bebas Neue',sans-serif;font-size:280px;line-height:0.9;color:#fff;text-align:left;font-style:italic">SHOW &amp;<br>SHINE</div>
<div style="position:absolute;left:70px;top:760px;width:800px;font-family:'Archivo',sans-serif;font-size:40px;line-height:1.05;color:#fff;text-align:left;font-weight:800">17 April · [Raceway] · Entry R[00]</div>
<div style="position:absolute;left:70px;top:650px;width:500px;font-family:'Archivo',sans-serif;font-size:36px;line-height:1.05;color:#ff2a2a;text-align:left;letter-spacing:8px">CARS · BIKES · MUSIC</div>`
  },
  {
    id: "ep-32-fashion-show",
    code: "32",
    name: "Fashion Show",
    fullLabel: "32. Fashion Show",
    category: "Music & Nightlife",
    formatLabel: "9:16",
    width: 1080,
    height: 1920,
    background: "#d9d2c7",
    photoSlotsCount: 1,
    innerHtml: `<div data-picture-slot style="position:absolute;left:160px;top:0px;width:760px;height:1920px;background:#8f8579;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;overflow:hidden;">Model photo</div>
<div style="position:absolute;left:20px;top:80px;width:140px;font-family:'Italiana',sans-serif;font-size:150px;line-height:1.05;color:#111;text-align:left;writing-mode:vertical-rl;">RUNWAY 2027</div>
<div style="position:absolute;left:930px;top:1000px;width:130px;font-family:'Italiana',sans-serif;font-size:90px;line-height:1.05;color:#111;text-align:left;writing-mode:vertical-rl;">COLLECTION ONE</div>
<div style="position:absolute;left:160px;top:1600px;width:760px;height:200px;box-sizing:border-box;background:#111;"></div>
<div style="position:absolute;left:160px;top:1640px;width:760px;font-family:'Archivo',sans-serif;font-size:44px;line-height:1.6;color:#d9d2c7;text-align:center;letter-spacing:8px">14 MAY · 19:00<br>[VENUE]</div>`
  },
  {
    id: "ep-33-awards-night",
    code: "33",
    name: "Awards Night",
    fullLabel: "33. Awards Night",
    category: "Celebrations",
    formatLabel: "4:5",
    width: 1080,
    height: 1350,
    background: "#090909",
    photoSlotsCount: 0,
    innerHtml: `<div style="position:absolute;left:538px;top:-100px;width:4px;height:900px;box-sizing:border-box;background:#d6af52;transform-origin:bottom;transform:rotate(-70deg);opacity:.35"></div>
<div style="position:absolute;left:538px;top:-100px;width:4px;height:900px;box-sizing:border-box;background:#d6af52;transform-origin:bottom;transform:rotate(-56deg);opacity:.35"></div>
<div style="position:absolute;left:538px;top:-100px;width:4px;height:900px;box-sizing:border-box;background:#d6af52;transform-origin:bottom;transform:rotate(-42deg);opacity:.35"></div>
<div style="position:absolute;left:538px;top:-100px;width:4px;height:900px;box-sizing:border-box;background:#d6af52;transform-origin:bottom;transform:rotate(-28deg);opacity:.35"></div>
<div style="position:absolute;left:538px;top:-100px;width:4px;height:900px;box-sizing:border-box;background:#d6af52;transform-origin:bottom;transform:rotate(-14deg);opacity:.35"></div>
<div style="position:absolute;left:538px;top:-100px;width:4px;height:900px;box-sizing:border-box;background:#d6af52;transform-origin:bottom;transform:rotate(0deg);opacity:.35"></div>
<div style="position:absolute;left:538px;top:-100px;width:4px;height:900px;box-sizing:border-box;background:#d6af52;transform-origin:bottom;transform:rotate(14deg);opacity:.35"></div>
<div style="position:absolute;left:538px;top:-100px;width:4px;height:900px;box-sizing:border-box;background:#d6af52;transform-origin:bottom;transform:rotate(28deg);opacity:.35"></div>
<div style="position:absolute;left:538px;top:-100px;width:4px;height:900px;box-sizing:border-box;background:#d6af52;transform-origin:bottom;transform:rotate(42deg);opacity:.35"></div>
<div style="position:absolute;left:538px;top:-100px;width:4px;height:900px;box-sizing:border-box;background:#d6af52;transform-origin:bottom;transform:rotate(56deg);opacity:.35"></div>
<div style="position:absolute;left:538px;top:-100px;width:4px;height:900px;box-sizing:border-box;background:#d6af52;transform-origin:bottom;transform:rotate(70deg);opacity:.35"></div>
<div style="position:absolute;left:390px;top:440px;width:300px;height:300px;box-sizing:border-box;background:#d6af52;transform:rotate(45deg);"></div>
<div style="position:absolute;left:390px;top:500px;width:300px;font-family:'Archivo',sans-serif;font-size:150px;line-height:1.05;color:#090909;text-align:center;">★</div>
<div style="position:absolute;left:0px;top:880px;width:1080px;font-family:'DM Serif Display',sans-serif;font-size:130px;line-height:1;color:#f7e7bb;text-align:center;">The Excellence<br>Awards</div>
<div style="position:absolute;left:0px;top:1190px;width:1080px;font-family:'Archivo',sans-serif;font-size:34px;line-height:1.05;color:#d6af52;text-align:center;letter-spacing:8px">30 APRIL 2027 · BLACK TIE</div>`
  },
  {
    id: "ep-34-health-screening",
    code: "34",
    name: "Health Screening",
    fullLabel: "34. Health Screening",
    category: "Community & Faith",
    formatLabel: "4:5",
    width: 1080,
    height: 1350,
    background: "#ffffff",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:0px;top:0px;width:1080px;height:620px;box-sizing:border-box;background:#00857c;"></div>
<div style="position:absolute;left:800px;top:80px;width:70px;height:210px;box-sizing:border-box;background:#fff;"></div>
<div style="position:absolute;left:730px;top:150px;width:210px;height:70px;box-sizing:border-box;background:#fff;"></div>
<div style="position:absolute;left:60px;top:110px;width:700px;font-family:'Syne',sans-serif;font-size:120px;line-height:1.05;color:#fff;text-align:left;font-weight:800">Free<br>health<br>day</div>
<div data-picture-slot style="position:absolute;left:60px;top:520px;width:960px;height:460px;background:#86b8b3;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;border-radius:32px;overflow:hidden;">Community photo</div>
<div style="position:absolute;left:60px;top:1030px;width:300px;font-family:'Archivo Black',sans-serif;font-size:42px;line-height:1.05;color:#00857c;text-align:center;">Blood<br>pressure</div>
<div style="position:absolute;left:390px;top:1030px;width:300px;font-family:'Archivo Black',sans-serif;font-size:42px;line-height:1.05;color:#00857c;text-align:center;">Sugar<br>test</div>
<div style="position:absolute;left:720px;top:1030px;width:300px;font-family:'Archivo Black',sans-serif;font-size:42px;line-height:1.05;color:#00857c;text-align:center;">Eye<br>check</div>
<div style="position:absolute;left:60px;top:1180px;width:960px;height:2px;box-sizing:border-box;background:#00857c;"></div>
<div style="position:absolute;left:60px;top:1215px;width:960px;font-family:'Archivo',sans-serif;font-size:36px;line-height:1.05;color:#123;text-align:center;font-weight:800">9 February · 08:00 · [Clinic or hall]</div>`
  },
  {
    id: "ep-35-braai-day",
    code: "35",
    name: "Braai Day",
    fullLabel: "35. Braai Day",
    category: "Celebrations",
    formatLabel: "1:1",
    width: 1080,
    height: 1080,
    background: "#2b1a12",
    photoSlotsCount: 0,
    innerHtml: `<div style="position:absolute;left:90px;top:90px;width:900px;height:900px;box-sizing:border-box;background:transparent;border-radius:50%;border:30px solid #e9672b"></div>
<div style="position:absolute;left:190px;top:270px;width:700px;height:10px;box-sizing:border-box;background:#6b4a38;"></div>
<div style="position:absolute;left:190px;top:360px;width:700px;height:10px;box-sizing:border-box;background:#6b4a38;"></div>
<div style="position:absolute;left:190px;top:450px;width:700px;height:10px;box-sizing:border-box;background:#6b4a38;"></div>
<div style="position:absolute;left:190px;top:540px;width:700px;height:10px;box-sizing:border-box;background:#6b4a38;"></div>
<div style="position:absolute;left:190px;top:630px;width:700px;height:10px;box-sizing:border-box;background:#6b4a38;"></div>
<div style="position:absolute;left:190px;top:720px;width:700px;height:10px;box-sizing:border-box;background:#6b4a38;"></div>
<div style="position:absolute;left:190px;top:810px;width:700px;height:10px;box-sizing:border-box;background:#6b4a38;"></div>
<div style="position:absolute;left:0px;top:250px;width:1080px;font-family:'Caveat',sans-serif;font-size:100px;line-height:1.05;color:#f7e3c4;text-align:center;">Come over for a</div>
<div style="position:absolute;left:0px;top:390px;width:1080px;font-family:'Bebas Neue',sans-serif;font-size:320px;line-height:1.05;color:#fff;text-align:center;">BRAAI</div>
<div style="position:absolute;left:0px;top:730px;width:1080px;font-family:'Archivo',sans-serif;font-size:44px;line-height:1.5;color:#f7e3c4;text-align:center;font-weight:800">Sat 13:00 · [Home address]<br>Bring your own drinks</div>`
  },
  {
    id: "ep-36-open-house",
    code: "36",
    name: "Open House",
    fullLabel: "36. Open House",
    category: "Business & Sports",
    formatLabel: "4:5",
    width: 1080,
    height: 1350,
    background: "#f4f4f2",
    photoSlotsCount: 1,
    innerHtml: `<div data-picture-slot style="position:absolute;left:0px;top:0px;width:1080px;height:860px;background:#8a9aa5;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;overflow:hidden;">Property photo</div>
<div style="position:absolute;left:60px;top:780px;width:520px;height:160px;box-sizing:border-box;background:#1b2a3a;"></div>
<div style="position:absolute;left:60px;top:825px;width:520px;font-family:'Archivo Black',sans-serif;font-size:64px;line-height:1.05;color:#fff;text-align:center;">OPEN HOUSE</div>
<div style="position:absolute;left:60px;top:990px;width:960px;font-family:'DM Serif Display',sans-serif;font-size:70px;line-height:1.05;color:#1b2a3a;text-align:left;">[3] bed · [2] bath · [2] garage</div>
<div style="position:absolute;left:60px;top:1110px;width:620px;font-family:'Archivo',sans-serif;font-size:36px;line-height:1.6;color:#444;text-align:left;">Sunday 11:00 – 14:00<br>[Street address]</div>
<div style="position:absolute;left:640px;top:1130px;width:380px;font-family:'Archivo Black',sans-serif;font-size:64px;line-height:1.05;color:#b4862b;text-align:right;">R[price]</div>
<div style="position:absolute;left:60px;top:1270px;width:960px;font-family:'Archivo',sans-serif;font-size:28px;line-height:1.05;color:#1b2a3a;text-align:left;">[Agent name] · [Contact number]</div>`
  },
  {
    id: "ep-37-story-school-reunion",
    code: "37",
    name: "Story School Reunion",
    fullLabel: "37. Story School Reunion",
    category: "Stories",
    formatLabel: "9:16",
    width: 1080,
    height: 1920,
    background: "#efe4cc",
    photoSlotsCount: 2,
    innerHtml: `<div style="position:absolute;left:0px;top:120px;width:1080px;font-family:'Caveat',sans-serif;font-size:130px;line-height:1;color:#7a1f1f;text-align:center;">Remember<br>when?</div>
<div data-picture-slot style="position:absolute;left:120px;top:520px;width:620px;height:700px;background:#9b8667;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;border:28px solid #fff;transform:rotate(-7deg);overflow:hidden;">Old class photo</div>
<div data-picture-slot style="position:absolute;left:420px;top:900px;width:540px;height:620px;background:#7c6a50;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;border:28px solid #fff;transform:rotate(6deg);overflow:hidden;">Recent photo</div>
<div style="position:absolute;left:0px;top:1600px;width:1080px;font-family:'Bebas Neue',sans-serif;font-size:150px;line-height:1.05;color:#2a1c10;text-align:center;">CLASS OF [YEAR]</div>
<div style="position:absolute;left:0px;top:1780px;width:1080px;font-family:'Archivo',sans-serif;font-size:36px;line-height:1.05;color:#7a1f1f;text-align:center;font-weight:800">Reunion · [Date] · [Venue]</div>`
  },
  {
    id: "ep-38-story-flash-sale",
    code: "38",
    name: "Story Flash Sale",
    fullLabel: "38. Story Flash Sale",
    category: "Stories",
    formatLabel: "9:16",
    width: 1080,
    height: 1920,
    background: "#e10600",
    photoSlotsCount: 0,
    innerHtml: `<div style="position:absolute;left:-40px;top:140px;width:1160px;font-family:'Archivo Black',sans-serif;font-size:700px;line-height:1.05;color:#fff;text-align:center;letter-spacing:-30px">50</div>
<div style="position:absolute;left:0px;top:880px;width:1080px;font-family:'Archivo Black',sans-serif;font-size:220px;line-height:1.05;color:#111;text-align:center;">% OFF</div>
<div style="position:absolute;left:-80px;top:1180px;width:1240px;height:150px;box-sizing:border-box;background:#fff200;transform:rotate(-6deg);"></div>
<div style="position:absolute;left:-80px;top:1205px;width:1240px;font-family:'Archivo Black',sans-serif;font-size:80px;line-height:1.05;color:#111;text-align:center;transform:rotate(-6deg);">TODAY ONLY · TODAY ONLY</div>
<div style="position:absolute;left:0px;top:1540px;width:1080px;font-family:'Archivo',sans-serif;font-size:48px;line-height:1.6;color:#fff;text-align:center;font-weight:800">[Store name]<br>Ends midnight · T&amp;Cs apply</div>`
  },
  {
    id: "ep-39-story-charity-walk",
    code: "39",
    name: "Story Charity Walk",
    fullLabel: "39. Story Charity Walk",
    category: "Stories",
    formatLabel: "9:16",
    width: 1080,
    height: 1920,
    background: "#f3f0ff",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:140px;top:-200px;width:800px;height:1100px;box-sizing:border-box;background:#6c4ce0;border-radius:400px"></div>
<div data-picture-slot style="position:absolute;left:200px;top:260px;width:680px;height:900px;background:#a391e8;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;border-radius:340px;overflow:hidden;">Walkers photo</div>
<div style="position:absolute;left:0px;top:1240px;width:1080px;font-family:'DM Serif Display',sans-serif;font-size:150px;line-height:1;color:#2a1a66;text-align:center;">Walk for<br>Hope</div>
<div style="position:absolute;left:0px;top:1610px;width:1080px;font-family:'Archivo',sans-serif;font-size:40px;line-height:1.05;color:#2a1a66;text-align:center;font-weight:800">5 km · 25 September · 07:00</div>
<div style="position:absolute;left:240px;top:1720px;width:600px;height:110px;box-sizing:border-box;background:#2a1a66;border-radius:60px"></div>
<div style="position:absolute;left:240px;top:1752px;width:600px;font-family:'Archivo',sans-serif;font-size:36px;line-height:1.05;color:#fff;text-align:center;">Register at [link]</div>`
  },
  {
    id: "ep-40-story-live-stream",
    code: "40",
    name: "Story Live Stream",
    fullLabel: "40. Story Live Stream",
    category: "Stories",
    formatLabel: "9:16",
    width: 1080,
    height: 1920,
    background: "#04121c",
    photoSlotsCount: 0,
    innerHtml: `<div style="position:absolute;left:90px;top:730px;width:18px;height:60px;box-sizing:border-box;background:#19e3c2;border-radius:9px"></div>
<div style="position:absolute;left:130px;top:662px;width:18px;height:197px;box-sizing:border-box;background:#19e3c2;border-radius:9px"></div>
<div style="position:absolute;left:170px;top:593px;width:18px;height:334px;box-sizing:border-box;background:#19e3c2;border-radius:9px"></div>
<div style="position:absolute;left:210px;top:525px;width:18px;height:471px;box-sizing:border-box;background:#19e3c2;border-radius:9px"></div>
<div style="position:absolute;left:250px;top:666px;width:18px;height:188px;box-sizing:border-box;background:#19e3c2;border-radius:9px"></div>
<div style="position:absolute;left:290px;top:598px;width:18px;height:325px;box-sizing:border-box;background:#19e3c2;border-radius:9px"></div>
<div style="position:absolute;left:330px;top:529px;width:18px;height:462px;box-sizing:border-box;background:#19e3c2;border-radius:9px"></div>
<div style="position:absolute;left:370px;top:671px;width:18px;height:179px;box-sizing:border-box;background:#19e3c2;border-radius:9px"></div>
<div style="position:absolute;left:410px;top:602px;width:18px;height:316px;box-sizing:border-box;background:#19e3c2;border-radius:9px"></div>
<div style="position:absolute;left:450px;top:534px;width:18px;height:453px;box-sizing:border-box;background:#19e3c2;border-radius:9px"></div>
<div style="position:absolute;left:490px;top:675px;width:18px;height:170px;box-sizing:border-box;background:#19e3c2;border-radius:9px"></div>
<div style="position:absolute;left:530px;top:607px;width:18px;height:307px;box-sizing:border-box;background:#19e3c2;border-radius:9px"></div>
<div style="position:absolute;left:570px;top:538px;width:18px;height:444px;box-sizing:border-box;background:#19e3c2;border-radius:9px"></div>
<div style="position:absolute;left:610px;top:680px;width:18px;height:161px;box-sizing:border-box;background:#19e3c2;border-radius:9px"></div>
<div style="position:absolute;left:650px;top:611px;width:18px;height:298px;box-sizing:border-box;background:#19e3c2;border-radius:9px"></div>
<div style="position:absolute;left:690px;top:543px;width:18px;height:435px;box-sizing:border-box;background:#19e3c2;border-radius:9px"></div>
<div style="position:absolute;left:730px;top:684px;width:18px;height:152px;box-sizing:border-box;background:#19e3c2;border-radius:9px"></div>
<div style="position:absolute;left:770px;top:616px;width:18px;height:289px;box-sizing:border-box;background:#19e3c2;border-radius:9px"></div>
<div style="position:absolute;left:810px;top:547px;width:18px;height:426px;box-sizing:border-box;background:#19e3c2;border-radius:9px"></div>
<div style="position:absolute;left:850px;top:689px;width:18px;height:143px;box-sizing:border-box;background:#19e3c2;border-radius:9px"></div>
<div style="position:absolute;left:890px;top:620px;width:18px;height:280px;box-sizing:border-box;background:#19e3c2;border-radius:9px"></div>
<div style="position:absolute;left:930px;top:552px;width:18px;height:417px;box-sizing:border-box;background:#19e3c2;border-radius:9px"></div>
<div style="position:absolute;left:970px;top:693px;width:18px;height:134px;box-sizing:border-box;background:#19e3c2;border-radius:9px"></div>
<div style="position:absolute;left:90px;top:150px;width:230px;height:90px;box-sizing:border-box;background:#ff3355;border-radius:50px"></div>
<div style="position:absolute;left:90px;top:170px;width:230px;font-family:'Archivo Black',sans-serif;font-size:44px;line-height:1.05;color:#fff;text-align:center;">LIVE</div>
<div style="position:absolute;left:90px;top:1100px;width:900px;font-family:'Syne',sans-serif;font-size:170px;line-height:1.05;color:#fff;text-align:left;font-weight:800">Tonight<br>at 20:00</div>
<div style="position:absolute;left:90px;top:1520px;width:900px;font-family:'Archivo',sans-serif;font-size:48px;line-height:1.05;color:#19e3c2;text-align:left;font-weight:800">[Show name] with [host]</div>
<div style="position:absolute;left:90px;top:1620px;width:900px;font-family:'Archivo',sans-serif;font-size:36px;line-height:1.05;color:#fff;text-align:left;">Set a reminder · [platform]</div>`
  },
  {
    id: "ep-41-muse-birthday",
    code: "41",
    name: "MUSE Birthday Issue",
    fullLabel: "41. MUSE Birthday Issue",
    category: "Celebrations",
    formatLabel: "4:5",
    width: 800,
    height: 1000,
    background: "#e9e2d6",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:0px;top:18px;width:800px;font-family:'Bodoni Moda',serif;font-size:300px;line-height:1;letter-spacing:-4px;text-align:center;color:#8c1c13;">MUSE</div>
<div data-picture-slot style="position:absolute;left:0px;top:110px;width:800px;height:800px;background:#b9aa9a;display:flex;align-items:center;justify-content:center;font:24px 'Montserrat',sans-serif;color:#fff;letter-spacing:2px;">Portrait of the guest of honour</div>
<div style="position:absolute;left:0px;top:850px;width:800px;height:150px;box-sizing:border-box;background:#e9e2d6"></div>
<div style="position:absolute;left:34px;top:715px;width:240px;font-family:'Montserrat',sans-serif;font-size:24px;line-height:1.4;letter-spacing:3px;text-align:left;color:#fff;text-shadow:0 2px 10px #000;">THE<br><b>BIRTHDAY</b><br>ISSUE</div>
<div style="position:absolute;left:580px;top:715px;width:190px;font-family:'Bodoni Moda',serif;font-size:30px;line-height:1.15;letter-spacing:0px;text-align:right;color:#fff;text-shadow:0 2px 10px #000;"><i>30 things<br>we love<br>about her</i></div>
<div style="position:absolute;left:34px;top:862px;width:500px;font-family:'Bodoni Moda',serif;font-size:54px;line-height:1;letter-spacing:0px;text-align:left;color:#17110f;font-style:italic;">Happy Birthday,</div>
<div style="position:absolute;left:34px;top:915px;width:520px;font-family:'Bodoni Moda',serif;font-size:74px;line-height:1;letter-spacing:12px;text-align:left;color:#8c1c13;">AMBER</div>
<div style="position:absolute;left:640px;top:880px;width:130px;height:70px;box-sizing:border-box;background:repeating-linear-gradient(90deg,#111 0 3px,transparent 3px 6px,#111 6px 7px,transparent 7px 11px)"></div>`
  },
  {
    id: "ep-61-welcome-conference",
    code: "61",
    name: "Welcome: Conference",
    fullLabel: "61. Welcome: Conference",
    category: "Business & Sports",
    formatLabel: "16:9",
    width: 1920,
    height: 1080,
    background: "#f7f5f0",
    photoSlotsCount: 0,
    innerHtml: `<div style="position:absolute;left:0px;top:0px;width:24px;height:1080px;box-sizing:border-box;background:#a4441f;"></div>
<div class="z" style="position:absolute;left:140px;top:100px;width:1640px;height:360px;display:flex;flex-direction:column;justify-content:flex-start;gap:36px">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:32px;line-height:1.15;color:#a4441f;letter-spacing:6px;">WELCOME TO</div>
<div class="x" style="font-family:'Playfair Display',serif;font-size:112px;line-height:1.15;color:#161616;">Annual Leadership<br>Conference</div>
</div>
<div class="z" style="position:absolute;left:140px;top:520px;width:1640px;height:490px;display:flex;flex-direction:column;justify-content:space-between">
<div style="display:flex;gap:40px;border-top:2px solid #161616;padding-top:28px">
<div style="width:280px"><div class="x" style="font-family:'Playfair Display',serif;font-size:52px;line-height:1.15;color:#a4441f;">09:00</div></div>
<div style="width:900px"><div class="x" style="font-family:'Archivo',sans-serif;font-size:46px;line-height:1.15;color:#161616;">Opening address</div></div>
<div style="flex:1"><div class="x" style="font-family:'Archivo',sans-serif;font-size:40px;line-height:1.15;color:#161616;text-align:right">Main hall</div></div>
</div>
<div style="display:flex;gap:40px;border-top:2px solid #161616;padding-top:28px">
<div style="width:280px"><div class="x" style="font-family:'Playfair Display',serif;font-size:52px;line-height:1.15;color:#a4441f;">10:30</div></div>
<div style="width:900px"><div class="x" style="font-family:'Archivo',sans-serif;font-size:46px;line-height:1.15;color:#161616;">Panel discussion</div></div>
<div style="flex:1"><div class="x" style="font-family:'Archivo',sans-serif;font-size:40px;line-height:1.15;color:#161616;text-align:right">Room A</div></div>
</div>
<div style="display:flex;gap:40px;border-top:2px solid #161616;padding-top:28px">
<div style="width:280px"><div class="x" style="font-family:'Playfair Display',serif;font-size:52px;line-height:1.15;color:#a4441f;">13:00</div></div>
<div style="width:900px"><div class="x" style="font-family:'Archivo',sans-serif;font-size:46px;line-height:1.15;color:#161616;">Lunch and networking</div></div>
<div style="flex:1"><div class="x" style="font-family:'Archivo',sans-serif;font-size:40px;line-height:1.15;color:#161616;text-align:right">Terrace</div></div>
</div>
</div>`
  },
  {
    id: "ep-62-welcome-church",
    code: "62",
    name: "Welcome: Church Programme",
    fullLabel: "62. Welcome: Church Programme",
    category: "Community & Faith",
    formatLabel: "16:9",
    width: 1920,
    height: 1080,
    background: "#14182b",
    photoSlotsCount: 0,
    innerHtml: `<div style="position:absolute;left:0px;top:0px;width:24px;height:1080px;box-sizing:border-box;background:#d4ac55;"></div>
<div class="z" style="position:absolute;left:140px;top:100px;width:1640px;height:360px;display:flex;flex-direction:column;justify-content:flex-start;gap:36px">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:32px;line-height:1.15;color:#d4ac55;letter-spacing:6px;">WELCOME TO</div>
<div class="x" style="font-family:'Playfair Display',serif;font-size:112px;line-height:1.15;color:#f4efe2;">Sunday Thanksgiving<br>Service</div>
</div>
<div class="z" style="position:absolute;left:140px;top:520px;width:1640px;height:490px;display:flex;flex-direction:column;justify-content:space-between">
<div style="display:flex;gap:40px;border-top:2px solid #f4efe2;padding-top:28px">
<div style="width:280px"><div class="x" style="font-family:'Playfair Display',serif;font-size:52px;line-height:1.15;color:#d4ac55;">09:00</div></div>
<div style="width:900px"><div class="x" style="font-family:'Archivo',sans-serif;font-size:46px;line-height:1.15;color:#f4efe2;">Praise and worship</div></div>
<div style="flex:1"><div class="x" style="font-family:'Archivo',sans-serif;font-size:40px;line-height:1.15;color:#f4efe2;text-align:right">Choir</div></div>
</div>
<div style="display:flex;gap:40px;border-top:2px solid #f4efe2;padding-top:28px">
<div style="width:280px"><div class="x" style="font-family:'Playfair Display',serif;font-size:52px;line-height:1.15;color:#d4ac55;">10:00</div></div>
<div style="width:900px"><div class="x" style="font-family:'Archivo',sans-serif;font-size:46px;line-height:1.15;color:#f4efe2;">The sermon</div></div>
<div style="flex:1"><div class="x" style="font-family:'Archivo',sans-serif;font-size:40px;line-height:1.15;color:#f4efe2;text-align:right">Pastor</div></div>
</div>
<div style="display:flex;gap:40px;border-top:2px solid #f4efe2;padding-top:28px">
<div style="width:280px"><div class="x" style="font-family:'Playfair Display',serif;font-size:52px;line-height:1.15;color:#d4ac55;">11:30</div></div>
<div style="width:900px"><div class="x" style="font-family:'Archivo',sans-serif;font-size:46px;line-height:1.15;color:#f4efe2;">Offering and prayer</div></div>
<div style="flex:1"><div class="x" style="font-family:'Archivo',sans-serif;font-size:40px;line-height:1.15;color:#f4efe2;text-align:right">Elders</div></div>
</div>
</div>`
  },
  {
    id: "ep-63-welcome-prize-giving",
    code: "63",
    name: "Welcome: Prize Giving",
    fullLabel: "63. Welcome: Prize Giving",
    category: "Community & Faith",
    formatLabel: "16:9",
    width: 1920,
    height: 1080,
    background: "#eef2ee",
    photoSlotsCount: 0,
    innerHtml: `<div style="position:absolute;left:0px;top:0px;width:24px;height:1080px;box-sizing:border-box;background:#1d7a4c;"></div>
<div class="z" style="position:absolute;left:140px;top:100px;width:1640px;height:360px;display:flex;flex-direction:column;justify-content:flex-start;gap:36px">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:32px;line-height:1.15;color:#1d7a4c;letter-spacing:6px;">WELCOME TO</div>
<div class="x" style="font-family:'Playfair Display',serif;font-size:112px;line-height:1.15;color:#10281c;">Annual School<br>Prize Giving</div>
</div>
<div class="z" style="position:absolute;left:140px;top:520px;width:1640px;height:490px;display:flex;flex-direction:column;justify-content:space-between">
<div style="display:flex;gap:40px;border-top:2px solid #10281c;padding-top:28px">
<div style="width:280px"><div class="x" style="font-family:'Playfair Display',serif;font-size:52px;line-height:1.15;color:#1d7a4c;">17:00</div></div>
<div style="width:900px"><div class="x" style="font-family:'Archivo',sans-serif;font-size:46px;line-height:1.15;color:#10281c;">Arrival of guests</div></div>
<div style="flex:1"><div class="x" style="font-family:'Archivo',sans-serif;font-size:40px;line-height:1.15;color:#10281c;text-align:right">Foyer</div></div>
</div>
<div style="display:flex;gap:40px;border-top:2px solid #10281c;padding-top:28px">
<div style="width:280px"><div class="x" style="font-family:'Playfair Display',serif;font-size:52px;line-height:1.15;color:#1d7a4c;">17:30</div></div>
<div style="width:900px"><div class="x" style="font-family:'Archivo',sans-serif;font-size:46px;line-height:1.15;color:#10281c;">Principal’s report</div></div>
<div style="flex:1"><div class="x" style="font-family:'Archivo',sans-serif;font-size:40px;line-height:1.15;color:#10281c;text-align:right">Hall</div></div>
</div>
<div style="display:flex;gap:40px;border-top:2px solid #10281c;padding-top:28px">
<div style="width:280px"><div class="x" style="font-family:'Playfair Display',serif;font-size:52px;line-height:1.15;color:#1d7a4c;">18:15</div></div>
<div style="width:900px"><div class="x" style="font-family:'Archivo',sans-serif;font-size:46px;line-height:1.15;color:#10281c;">Awards ceremony</div></div>
<div style="flex:1"><div class="x" style="font-family:'Archivo',sans-serif;font-size:40px;line-height:1.15;color:#10281c;text-align:right">Hall</div></div>
</div>
</div>`
  },
  {
    id: "ep-64-cert-appreciation",
    code: "64",
    name: "Certificate: Appreciation",
    fullLabel: "64. Certificate: Appreciation",
    category: "Celebrations",
    formatLabel: "A3",
    width: 1754,
    height: 1240,
    background: "#fbf8f0",
    photoSlotsCount: 0,
    innerHtml: `<div style="position:absolute;left:50px;top:50px;width:1654px;height:1140px;box-sizing:border-box;background:transparent;border:14px solid #13294b"></div>
<div style="position:absolute;left:86px;top:86px;width:1582px;height:1068px;box-sizing:border-box;background:transparent;border:2px solid #b8933f"></div>
<div class="z" style="position:absolute;left:227px;top:170px;width:1300px;height:720px;display:flex;flex-direction:column;justify-content:space-between;align-items:center;text-align:center">
<div class="x" style="font-family:'Cormorant Garamond',serif;font-size:86px;line-height:1.15;color:#13294b;">Certificate of Appreciation</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:30px;line-height:1.15;color:#8a6f2c;letter-spacing:6px;">PRESENTED TO</div>
<div class="x" style="font-family:'Playfair Display',serif;font-size:120px;line-height:1.15;color:#13294b;font-style:italic">[Recipient Name]</div>
<div class="x" style="font-family:'Cormorant Garamond',serif;font-size:42px;line-height:1.15;color:#13294b;">in recognition of valued service to [organisation]</div>
</div>
<div class="z" style="position:absolute;left:280px;top:970px;width:360px;height:90px;display:flex;flex-direction:column;border-top:2px solid #13294b;align-items:center;padding-top:14px">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:28px;line-height:1.15;color:#13294b;">Signature</div>
</div>
<div class="z" style="position:absolute;left:1114px;top:970px;width:360px;height:90px;display:flex;flex-direction:column;border-top:2px solid #13294b;align-items:center;padding-top:14px">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:28px;line-height:1.15;color:#13294b;">Date</div>
</div>`
  },
  {
    id: "ep-65-cert-completion",
    code: "65",
    name: "Certificate: Completion",
    fullLabel: "65. Certificate: Completion",
    category: "Business & Sports",
    formatLabel: "A3",
    width: 1754,
    height: 1240,
    background: "#ffffff",
    photoSlotsCount: 0,
    innerHtml: `<div style="position:absolute;left:0px;top:0px;width:1754px;height:60px;box-sizing:border-box;background:#9b1c31;"></div>
<div style="position:absolute;left:0px;top:1180px;width:1754px;height:60px;box-sizing:border-box;background:#9b1c31;"></div>
<div style="position:absolute;left:80px;top:60px;width:90px;height:230px;box-sizing:border-box;background:#c9a44c;"></div>
<div class="z" style="position:absolute;left:227px;top:170px;width:1300px;height:720px;display:flex;flex-direction:column;justify-content:space-between;align-items:center;text-align:center">
<div class="x" style="font-family:'Cormorant Garamond',serif;font-size:86px;line-height:1.15;color:#1c1c1c;">Certificate of Completion</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:30px;line-height:1.15;color:#9b1c31;letter-spacing:6px;">PRESENTED TO</div>
<div class="x" style="font-family:'Playfair Display',serif;font-size:120px;line-height:1.15;color:#1c1c1c;font-style:italic">[Recipient Name]</div>
<div class="x" style="font-family:'Cormorant Garamond',serif;font-size:42px;line-height:1.15;color:#1c1c1c;">for successfully completing [course name]</div>
</div>
<div class="z" style="position:absolute;left:280px;top:970px;width:360px;height:90px;display:flex;flex-direction:column;border-top:2px solid #1c1c1c;align-items:center;padding-top:14px">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:28px;line-height:1.15;color:#1c1c1c;">Signature</div>
</div>
<div class="z" style="position:absolute;left:1114px;top:970px;width:360px;height:90px;display:flex;flex-direction:column;border-top:2px solid #1c1c1c;align-items:center;padding-top:14px">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:28px;line-height:1.15;color:#1c1c1c;">Date</div>
</div>`
  },
  {
    id: "ep-66-cert-sports-award",
    code: "66",
    name: "Certificate: Sports Award",
    fullLabel: "66. Certificate: Sports Award",
    category: "Business & Sports",
    formatLabel: "A3",
    width: 1754,
    height: 1240,
    background: "#0f2a20",
    photoSlotsCount: 0,
    innerHtml: `<div style="position:absolute;left:60px;top:60px;width:1634px;height:1120px;box-sizing:border-box;background:transparent;border:12px double #d8b257;"></div>
<div class="z" style="position:absolute;left:227px;top:170px;width:1300px;height:720px;display:flex;flex-direction:column;justify-content:space-between;align-items:center;text-align:center">
<div class="x" style="font-family:'Cormorant Garamond',serif;font-size:86px;line-height:1.15;color:#f4eedc;">Sporting Excellence Award</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:30px;line-height:1.15;color:#d8b257;letter-spacing:6px;">PRESENTED TO</div>
<div class="x" style="font-family:'Playfair Display',serif;font-size:120px;line-height:1.15;color:#f4eedc;font-style:italic">[Recipient Name]</div>
<div class="x" style="font-family:'Cormorant Garamond',serif;font-size:42px;line-height:1.15;color:#f4eedc;">Player of the season · [team] · [year]</div>
</div>
<div class="z" style="position:absolute;left:280px;top:970px;width:360px;height:90px;display:flex;flex-direction:column;border-top:2px solid #f4eedc;align-items:center;padding-top:14px">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:28px;line-height:1.15;color:#f4eedc;">Signature</div>
</div>
<div class="z" style="position:absolute;left:1114px;top:970px;width:360px;height:90px;display:flex;flex-direction:column;border-top:2px solid #f4eedc;align-items:center;padding-top:14px">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:28px;line-height:1.15;color:#f4eedc;">Date</div>
</div>`
  },
  {
    id: "ep-67-wine-evening",
    code: "67",
    name: "Wine Evening",
    fullLabel: "67. Wine Evening",
    category: "Celebrations",
    formatLabel: "A3",
    width: 1754,
    height: 1240,
    background: "#3a0f1f",
    photoSlotsCount: 1,
    innerHtml: `<div data-picture-slot style="position:absolute;left:0px;top:0px;width:760px;height:1240px;background:#6b5a58;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;">Photo</div>
<div class="z" style="position:absolute;left:860px;top:140px;width:800px;height:960px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:30px;line-height:1.15;color:#d8b98a;letter-spacing:6px;">AN EVENING OF</div>
<div class="x" style="font-family:'Cormorant Garamond',serif;font-size:150px;line-height:1;color:#f6ead9;">Wine &amp;<br>Cheese</div>
<div style="width:160px;height:3px;background:#d8b98a"></div>
<div class="x" style="font-family:'Cormorant Garamond',serif;font-size:46px;line-height:1.15;color:#f6ead9;font-style:italic">Six wines, paired courses<br>and live strings</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:34px;line-height:1.6;color:#d8b98a;">16 October · 18:30<br>[Estate] · R[000]</div>
</div>`
  },
  {
    id: "ep-68-jazz-supper",
    code: "68",
    name: "Jazz Supper",
    fullLabel: "68. Jazz Supper",
    category: "Music & Nightlife",
    formatLabel: "A3",
    width: 1754,
    height: 1240,
    background: "#0f2233",
    photoSlotsCount: 1,
    innerHtml: `<div data-picture-slot style="position:absolute;left:994px;top:0px;width:760px;height:1240px;background:#6b5a58;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;">Photo</div>
<div class="z" style="position:absolute;left:100px;top:140px;width:800px;height:960px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:30px;line-height:1.15;color:#e0a458;letter-spacing:6px;">AN EVENING OF</div>
<div class="x" style="font-family:'Cormorant Garamond',serif;font-size:150px;line-height:1;color:#eef0e8;">Jazz &amp;<br>Supper</div>
<div style="width:160px;height:3px;background:#e0a458"></div>
<div class="x" style="font-family:'Cormorant Garamond',serif;font-size:46px;line-height:1.15;color:#eef0e8;font-style:italic">Three courses and<br>a live quartet</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:34px;line-height:1.6;color:#e0a458;">6 November · 19:00<br>[Venue] · R[000]</div>
</div>`
  },
  {
    id: "ep-69-chefs-table",
    code: "69",
    name: "Chef’s Table",
    fullLabel: "69. Chef’s Table",
    category: "Celebrations",
    formatLabel: "A3",
    width: 1754,
    height: 1240,
    background: "#ece5d8",
    photoSlotsCount: 1,
    innerHtml: `<div data-picture-slot style="position:absolute;left:0px;top:0px;width:760px;height:1240px;background:#6b5a58;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;">Photo</div>
<div class="z" style="position:absolute;left:860px;top:140px;width:800px;height:960px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:30px;line-height:1.15;color:#8a4b22;letter-spacing:6px;">YOU ARE INVITED TO</div>
<div class="x" style="font-family:'Cormorant Garamond',serif;font-size:150px;line-height:1;color:#23271f;">The Chef’s<br>Table</div>
<div style="width:160px;height:3px;background:#8a4b22"></div>
<div class="x" style="font-family:'Cormorant Garamond',serif;font-size:46px;line-height:1.15;color:#23271f;font-style:italic">Five courses for<br>twenty guests</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:34px;line-height:1.6;color:#8a4b22;">20 November · 18:00<br>[Restaurant] · R[000]</div>
</div>`
  },
  {
    id: "ep-70-soccer-showdown",
    code: "70",
    name: "Soccer Showdown",
    fullLabel: "70. Soccer Showdown",
    category: "Business & Sports",
    formatLabel: "16:9",
    width: 1920,
    height: 1080,
    background: "#0a2472",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:1220px;top:0px;width:300px;height:1080px;box-sizing:border-box;background:#ffd000;clip-path:polygon(40% 0,100% 0,60% 100%,0 100%)"></div>
<div data-picture-slot style="position:absolute;left:1400px;top:120px;width:440px;height:840px;background:#56657f;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;">Photo</div>
<div class="z" style="position:absolute;left:100px;top:100px;width:1040px;height:880px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:30px;line-height:1.15;color:#ffd000;letter-spacing:6px;">[ORGANISER] PRESENTS</div>
<div class="x" style="font-family:'Anton',sans-serif;font-size:190px;line-height:1.1;color:#ffffff;">SOCCER<br>SHOWDOWN</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:52px;line-height:1.15;color:#ffd000;font-weight:800">16 teams · Prize R[00 000]</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:38px;line-height:1.6;color:#ffffff;">30 October · [Sports ground]<br>Entry R[000] per team</div>
</div>`
  },
  {
    id: "ep-71-netball-challenge",
    code: "71",
    name: "Netball Challenge",
    fullLabel: "71. Netball Challenge",
    category: "Business & Sports",
    formatLabel: "16:9",
    width: 1920,
    height: 1080,
    background: "#4a0d3f",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:1220px;top:0px;width:300px;height:1080px;box-sizing:border-box;background:#ff7ab6;clip-path:polygon(40% 0,100% 0,60% 100%,0 100%)"></div>
<div data-picture-slot style="position:absolute;left:1400px;top:120px;width:440px;height:840px;background:#56657f;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;">Photo</div>
<div class="z" style="position:absolute;left:100px;top:100px;width:1040px;height:880px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:30px;line-height:1.15;color:#ff7ab6;letter-spacing:6px;">[ORGANISER] PRESENTS</div>
<div class="x" style="font-family:'Anton',sans-serif;font-size:190px;line-height:1.1;color:#ffffff;">NETBALL<br>CHALLENGE</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:52px;line-height:1.15;color:#ff7ab6;font-weight:800">12 teams · Trophy and medals</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:38px;line-height:1.6;color:#ffffff;">13 November · [Courts]<br>Entry R[000] per team</div>
</div>`
  },
  {
    id: "ep-72-athletics-meet",
    code: "72",
    name: "Athletics Meet",
    fullLabel: "72. Athletics Meet",
    category: "Business & Sports",
    formatLabel: "16:9",
    width: 1920,
    height: 1080,
    background: "#10151c",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:1220px;top:0px;width:300px;height:1080px;box-sizing:border-box;background:#b6f23a;clip-path:polygon(40% 0,100% 0,60% 100%,0 100%)"></div>
<div data-picture-slot style="position:absolute;left:1400px;top:120px;width:440px;height:840px;background:#56657f;display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;">Photo</div>
<div class="z" style="position:absolute;left:100px;top:100px;width:1040px;height:880px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:30px;line-height:1.15;color:#b6f23a;letter-spacing:6px;">[ORGANISER] PRESENTS</div>
<div class="x" style="font-family:'Anton',sans-serif;font-size:190px;line-height:1.1;color:#ffffff;">ATHLETICS<br>MEET</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:52px;line-height:1.15;color:#b6f23a;font-weight:800">Track and field · All ages</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:38px;line-height:1.6;color:#ffffff;">27 November · [Stadium]<br>Spectators R[00]</div>
</div>`
  },
  {
    id: "ep-85-basketball-jam",
    code: "85",
    name: "Basketball Jam",
    fullLabel: "85. Basketball Jam",
    category: "Business & Sports",
    formatLabel: "16:9",
    width: 1920,
    height: 1080,
    background: "#111111",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:1150px;top:-100px;width:300px;height:1300px;box-sizing:border-box;background:#ff6a13;transform:skewX(-18deg)"></div>
<div style="position:absolute;left:1500px;top:-100px;width:80px;height:1300px;box-sizing:border-box;background:#ffffff;transform:skewX(-18deg)"></div>
<div data-picture-slot style="position:absolute;left:1180px;top:130px;width:660px;height:950px;background:linear-gradient(#8a93a8,#3c4356);display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;">Photo</div>
<div class="z" style="position:absolute;left:90px;top:100px;width:930px;height:880px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:32px;line-height:1.15;color:#ff6a13;letter-spacing:6px;">[CITY] PRESENTS</div>
<div class="x" style="font-family:'Anton',sans-serif;font-size:180px;line-height:1.12;color:#ffffff;">BASKETBALL<br>JAM</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:54px;line-height:1.15;color:#ff6a13;font-weight:800">5-on-5 · 16 teams</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:38px;line-height:1.5;color:#ffffff;font-weight:800">18 September · [Arena]<br>Entry R[000] per team</div>
</div>`
  },
  {
    id: "ep-86-podcast-thumbnail",
    code: "86",
    name: "Podcast Thumbnail",
    fullLabel: "86. Podcast Thumbnail",
    category: "Music & Nightlife",
    formatLabel: "16:9",
    width: 1920,
    height: 1080,
    background: "#00d1c1",
    photoSlotsCount: 1,
    innerHtml: `<div data-picture-slot style="position:absolute;left:960px;top:0px;width:960px;height:1080px;background:linear-gradient(#7a808c,#363b45);display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;clip-path:polygon(18% 0,100% 0,100% 100%,0 100%)">Photo</div>
<div class="z" style="position:absolute;left:90px;top:100px;width:980px;height:880px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Anton',sans-serif;font-size:230px;line-height:1.12;color:#111111;">MONEY<br>TALKS</div>
<div style="align-self:flex-start;background:#111111;padding:12px 36px;transform:rotate(-3deg)">
<div class="x" style="font-family:'Anton',sans-serif;font-size:52px;line-height:1.15;color:#ffffff;">EPISODE 12</div>
</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:38px;line-height:1.5;color:#111111;font-weight:800">With [Guest Name]<br>New every Thursday</div>
</div>`
  },
  {
    id: "ep-87-cycle-challenge",
    code: "87",
    name: "Cycle Challenge",
    fullLabel: "87. Cycle Challenge",
    category: "Business & Sports",
    formatLabel: "16:9",
    width: 1920,
    height: 1080,
    background: "#ff5c2b",
    photoSlotsCount: 1,
    innerHtml: `<div class="z" style="position:absolute;left:0px;top:20px;width:1920px;height:440px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Anton',sans-serif;font-size:320px;line-height:1.15;color:transparent;-webkit-text-stroke:6px #111111;text-align:center;white-space:nowrap">CYCLING</div>
</div>
<div data-picture-slot style="position:absolute;left:600px;top:450px;width:720px;height:630px;background:linear-gradient(#6f7a68,#333a30);display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;border-radius:360px 360px 0 0">Photo</div>
<div class="z" style="position:absolute;left:70px;top:520px;width:490px;height:480px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Anton',sans-serif;font-size:150px;line-height:1.15;color:#111111;">94<br>KM</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:30px;line-height:1.15;color:#111111;letter-spacing:6px;">[SPONSOR]</div>
</div>
<div class="z" style="position:absolute;left:1360px;top:620px;width:490px;height:380px;display:flex;flex-direction:column;justify-content:flex-end;text-align:right">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:38px;line-height:1.5;color:#111111;font-weight:800">Sunday<br>10 October<br>06:00 · [Town]</div>
</div>`
  },
  {
    id: "ep-88-music-festival",
    code: "88",
    name: "Music Festival",
    fullLabel: "88. Music Festival",
    category: "Music & Nightlife",
    formatLabel: "16:9",
    width: 1920,
    height: 1080,
    background: "#2a0f5e",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:1080px;top:-320px;width:1050px;height:1050px;box-sizing:border-box;background:#ff3d8a;border-radius:50%"></div>
<div style="position:absolute;left:1420px;top:380px;width:850px;height:850px;box-sizing:border-box;background:#ffc400;border-radius:50%"></div>
<div data-picture-slot style="position:absolute;left:1150px;top:130px;width:620px;height:860px;background:linear-gradient(#77739a,#35324f);display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;border-radius:310px">Photo</div>
<div class="z" style="position:absolute;left:90px;top:120px;width:960px;height:840px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Anton',sans-serif;font-size:200px;line-height:1.12;color:#ffffff;">SPRING<br>SOUNDS</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:56px;line-height:1.15;color:#ffc400;font-weight:800">Two stages · 12 acts</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:38px;line-height:1.5;color:#ffffff;font-weight:800">25 September · [Park]<br>Tickets from R[00]</div>
</div>`
  },
  {
    id: "ep-89-digital-summit",
    code: "89",
    name: "Digital Summit",
    fullLabel: "89. Digital Summit",
    category: "Business & Sports",
    formatLabel: "16:9",
    width: 1920,
    height: 1080,
    background: "#07101f",
    photoSlotsCount: 0,
    innerHtml: `<div style="position:absolute;left:1080px;top:130px;width:85px;height:950px;box-sizing:border-box;background:rgba(70,150,255,0.2);"></div>
<div style="position:absolute;left:1185px;top:240px;width:85px;height:730px;box-sizing:border-box;background:rgba(70,150,255,0.3);"></div>
<div style="position:absolute;left:1290px;top:350px;width:85px;height:510px;box-sizing:border-box;background:rgba(70,150,255,0.4);"></div>
<div style="position:absolute;left:1395px;top:130px;width:85px;height:950px;box-sizing:border-box;background:rgba(70,150,255,0.5);"></div>
<div style="position:absolute;left:1500px;top:240px;width:85px;height:730px;box-sizing:border-box;background:rgba(70,150,255,0.6);"></div>
<div style="position:absolute;left:1605px;top:350px;width:85px;height:510px;box-sizing:border-box;background:rgba(70,150,255,0.7);"></div>
<div style="position:absolute;left:1710px;top:130px;width:85px;height:950px;box-sizing:border-box;background:rgba(70,150,255,0.8);"></div>
<div style="position:absolute;left:1815px;top:240px;width:85px;height:730px;box-sizing:border-box;background:rgba(70,150,255,0.9);"></div>
<div class="z" style="position:absolute;left:90px;top:95px;width:940px;height:895px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:32px;line-height:1.15;color:#52e0ff;letter-spacing:6px;">[ORGANISATION]</div>
<div class="x" style="font-family:'Anton',sans-serif;font-size:160px;line-height:1.12;color:#ffffff;">DIGITAL<br>SUMMIT</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:38px;line-height:1.5;color:#ffffff;font-weight:800">14 – 15 July · [Centre]<br>Speakers and workshops</div>
<div style="align-self:flex-start;background:#52e0ff;padding:12px 36px;transform:rotate(-3deg)">
<div class="x" style="font-family:'Anton',sans-serif;font-size:52px;line-height:1.15;color:#07101f;">REGISTER NOW</div>
</div>
</div>`
  },
  {
    id: "ep-90-rugby-derby",
    code: "90",
    name: "Rugby Derby",
    fullLabel: "90. Rugby Derby",
    category: "Business & Sports",
    formatLabel: "16:9",
    width: 1920,
    height: 1080,
    background: "#063b2a",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:1150px;top:-100px;width:300px;height:1300px;box-sizing:border-box;background:#ffcc00;transform:skewX(-18deg)"></div>
<div style="position:absolute;left:1500px;top:-100px;width:80px;height:1300px;box-sizing:border-box;background:#ffffff;transform:skewX(-18deg)"></div>
<div data-picture-slot style="position:absolute;left:1180px;top:130px;width:660px;height:950px;background:linear-gradient(#8a93a8,#3c4356);display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;">Photo</div>
<div class="z" style="position:absolute;left:90px;top:100px;width:930px;height:880px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:32px;line-height:1.15;color:#ffcc00;letter-spacing:6px;">THE BIG ONE</div>
<div class="x" style="font-family:'Anton',sans-serif;font-size:210px;line-height:1.12;color:#ffffff;">DERBY<br>DAY</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:54px;line-height:1.15;color:#ffcc00;font-weight:800">[Home] vs [Away]</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:38px;line-height:1.5;color:#ffffff;font-weight:800">28 August · 15:00<br>[Stadium] · R[00]</div>
</div>`
  },
  {
    id: "ep-91-news-thumbnail",
    code: "91",
    name: "News Thumbnail",
    fullLabel: "91. News Thumbnail",
    category: "Community & Faith",
    formatLabel: "16:9",
    width: 1920,
    height: 1080,
    background: "#ffd400",
    photoSlotsCount: 1,
    innerHtml: `<div data-picture-slot style="position:absolute;left:960px;top:0px;width:960px;height:1080px;background:linear-gradient(#7a808c,#363b45);display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;clip-path:polygon(18% 0,100% 0,100% 100%,0 100%)">Photo</div>
<div class="z" style="position:absolute;left:90px;top:100px;width:980px;height:880px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Anton',sans-serif;font-size:230px;line-height:1.12;color:#111111;">THE BIG<br>DEBATE</div>
<div style="align-self:flex-start;background:#e10600;padding:12px 36px;transform:rotate(-3deg)">
<div class="x" style="font-family:'Anton',sans-serif;font-size:52px;line-height:1.15;color:#ffffff;">LIVE 19:00</div>
</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:38px;line-height:1.5;color:#111111;font-weight:800">[Host] with [panel]<br>On [channel]</div>
</div>`
  },
  {
    id: "ep-92-fitness-festival",
    code: "92",
    name: "Fitness Festival",
    fullLabel: "92. Fitness Festival",
    category: "Business & Sports",
    formatLabel: "16:9",
    width: 1920,
    height: 1080,
    background: "#c6f432",
    photoSlotsCount: 1,
    innerHtml: `<div class="z" style="position:absolute;left:0px;top:20px;width:1920px;height:440px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Anton',sans-serif;font-size:320px;line-height:1.15;color:transparent;-webkit-text-stroke:6px #10180a;text-align:center;white-space:nowrap">FITNESS</div>
</div>
<div data-picture-slot style="position:absolute;left:600px;top:450px;width:720px;height:630px;background:linear-gradient(#6f7a68,#333a30);display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;border-radius:360px 360px 0 0">Photo</div>
<div class="z" style="position:absolute;left:70px;top:520px;width:490px;height:480px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Anton',sans-serif;font-size:150px;line-height:1.15;color:#10180a;">FREE<br>DAY</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:30px;line-height:1.15;color:#10180a;letter-spacing:6px;">[SPONSOR]</div>
</div>
<div class="z" style="position:absolute;left:1360px;top:620px;width:490px;height:380px;display:flex;flex-direction:column;justify-content:flex-end;text-align:right">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:38px;line-height:1.5;color:#10180a;font-weight:800">Saturday<br>7 August<br>[Sports ground]</div>
</div>`
  },
  {
    id: "ep-93-youth-summer-camp",
    code: "93",
    name: "Youth Summer Camp",
    fullLabel: "93. Youth Summer Camp",
    category: "Community & Faith",
    formatLabel: "16:9",
    width: 1920,
    height: 1080,
    background: "#0057b8",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:1080px;top:-320px;width:1050px;height:1050px;box-sizing:border-box;background:#19d3a2;border-radius:50%"></div>
<div style="position:absolute;left:1420px;top:380px;width:850px;height:850px;box-sizing:border-box;background:#ffe45c;border-radius:50%"></div>
<div data-picture-slot style="position:absolute;left:1150px;top:130px;width:620px;height:860px;background:linear-gradient(#77739a,#35324f);display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;border-radius:310px">Photo</div>
<div class="z" style="position:absolute;left:90px;top:120px;width:960px;height:840px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Anton',sans-serif;font-size:200px;line-height:1.12;color:#ffffff;">SUMMER<br>CAMP</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:56px;line-height:1.15;color:#ffe45c;font-weight:800">Ages 13 to 18</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:38px;line-height:1.5;color:#ffffff;font-weight:800">6 – 10 December · [Camp]<br>R[000] all included</div>
</div>`
  },
  {
    id: "ep-94-career-week",
    code: "94",
    name: "Career Week",
    fullLabel: "94. Career Week",
    category: "Business & Sports",
    formatLabel: "16:9",
    width: 1920,
    height: 1080,
    background: "#1a0b2e",
    photoSlotsCount: 0,
    innerHtml: `<div style="position:absolute;left:1080px;top:130px;width:85px;height:950px;box-sizing:border-box;background:rgba(190,90,255,0.2);"></div>
<div style="position:absolute;left:1185px;top:240px;width:85px;height:730px;box-sizing:border-box;background:rgba(190,90,255,0.3);"></div>
<div style="position:absolute;left:1290px;top:350px;width:85px;height:510px;box-sizing:border-box;background:rgba(190,90,255,0.4);"></div>
<div style="position:absolute;left:1395px;top:130px;width:85px;height:950px;box-sizing:border-box;background:rgba(190,90,255,0.5);"></div>
<div style="position:absolute;left:1500px;top:240px;width:85px;height:730px;box-sizing:border-box;background:rgba(190,90,255,0.6);"></div>
<div style="position:absolute;left:1605px;top:350px;width:85px;height:510px;box-sizing:border-box;background:rgba(190,90,255,0.7);"></div>
<div style="position:absolute;left:1710px;top:130px;width:85px;height:950px;box-sizing:border-box;background:rgba(190,90,255,0.8);"></div>
<div style="position:absolute;left:1815px;top:240px;width:85px;height:730px;box-sizing:border-box;background:rgba(190,90,255,0.9);"></div>
<div class="z" style="position:absolute;left:90px;top:95px;width:940px;height:895px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:32px;line-height:1.15;color:#ffb703;letter-spacing:6px;">[SCHOOL OR CAMPUS]</div>
<div class="x" style="font-family:'Anton',sans-serif;font-size:160px;line-height:1.12;color:#ffffff;">CAREER<br>WEEK</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:38px;line-height:1.5;color:#ffffff;font-weight:800">3 – 7 May · [Main hall]<br>Bursaries and mentors</div>
<div style="align-self:flex-start;background:#ffb703;padding:12px 36px;transform:rotate(-3deg)">
<div class="x" style="font-family:'Anton',sans-serif;font-size:52px;line-height:1.15;color:#07101f;">REGISTER NOW</div>
</div>
</div>`
  },
  {
    id: "ep-95-boxing-night",
    code: "95",
    name: "Boxing Night",
    fullLabel: "95. Boxing Night",
    category: "Business & Sports",
    formatLabel: "16:9",
    width: 1920,
    height: 1080,
    background: "#4a0508",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:1150px;top:-100px;width:300px;height:1300px;box-sizing:border-box;background:#ff2d2d;transform:skewX(-18deg)"></div>
<div style="position:absolute;left:1500px;top:-100px;width:80px;height:1300px;box-sizing:border-box;background:#ffffff;transform:skewX(-18deg)"></div>
<div data-picture-slot style="position:absolute;left:1180px;top:130px;width:660px;height:950px;background:linear-gradient(#8a93a8,#3c4356);display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;">Photo</div>
<div class="z" style="position:absolute;left:90px;top:100px;width:930px;height:880px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:32px;line-height:1.15;color:#ff2d2d;letter-spacing:6px;">LIVE AND UNDERCARD</div>
<div class="x" style="font-family:'Anton',sans-serif;font-size:210px;line-height:1.12;color:#ffffff;">FIGHT<br>NIGHT</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:54px;line-height:1.15;color:#ff2d2d;font-weight:800">[Fighter] vs [Fighter]</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:38px;line-height:1.5;color:#ffffff;font-weight:800">12 June · [Arena]<br>Tickets R[000]</div>
</div>`
  },
  {
    id: "ep-96-product-drop",
    code: "96",
    name: "Product Drop",
    fullLabel: "96. Product Drop",
    category: "Celebrations",
    formatLabel: "16:9",
    width: 1920,
    height: 1080,
    background: "#ff5ca8",
    photoSlotsCount: 1,
    innerHtml: `<div data-picture-slot style="position:absolute;left:960px;top:0px;width:960px;height:1080px;background:linear-gradient(#7a808c,#363b45);display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;clip-path:polygon(18% 0,100% 0,100% 100%,0 100%)">Photo</div>
<div class="z" style="position:absolute;left:90px;top:100px;width:980px;height:880px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Anton',sans-serif;font-size:230px;line-height:1.12;color:#111111;">NEW<br>DROP</div>
<div style="align-self:flex-start;background:#2b0b4d;padding:12px 36px;transform:rotate(-3deg)">
<div class="x" style="font-family:'Anton',sans-serif;font-size:52px;line-height:1.15;color:#ffffff;">FRIDAY</div>
</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:38px;line-height:1.5;color:#111111;font-weight:800">Online and in store<br>[Brand name]</div>
</div>`
  },
  {
    id: "ep-97-breaking-news",
    code: "97",
    name: "Breaking News",
    fullLabel: "97. Breaking News",
    category: "Community & Faith",
    formatLabel: "16:9",
    width: 1920,
    height: 1080,
    background: "#b3000f",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:1217px;top:-100px;width:293px;height:1280px;box-sizing:border-box;background:#ffd000;transform:skewX(-16deg)"></div>
<div style="position:absolute;left:1641px;top:-100px;width:50px;height:1280px;box-sizing:border-box;background:#ffffff;transform:skewX(-16deg)"></div>
<div data-picture-slot style="position:absolute;left:1152px;top:118px;width:652px;height:961px;background:linear-gradient(#8a91a5,#343a4c);display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;">Photo</div>
<div class="z" style="position:absolute;left:80px;top:70px;width:960px;height:940px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:30px;line-height:1.15;color:#ffd000;letter-spacing:6px;">LIVE COVERAGE</div>
<div class="x" style="font-family:'Anton',sans-serif;font-size:206px;line-height:1.12;color:#ffffff;white-space:nowrap">BREAKING<br>NEWS</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:50px;line-height:1.15;color:#ffd000;font-weight:800">[Headline in one line]</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:36px;line-height:1.45;color:#ffffff;font-weight:800">Tonight at 19:00<br>[Channel]</div>
</div>`
  },
  {
    id: "ep-98-transfer-announcement",
    code: "98",
    name: "Transfer Announcement",
    fullLabel: "98. Transfer Announcement",
    category: "Business & Sports",
    formatLabel: "4:5",
    width: 1080,
    height: 1350,
    background: "#06122e",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:0;top:647px;width:1080px;height:703px;overflow:hidden">
<div style="position:absolute;left:0;top:-647px">
<div style="position:absolute;left:228px;top:-100px;width:432px;height:1550px;box-sizing:border-box;background:#ffd000;transform:skewX(-16deg)"></div>
<div style="position:absolute;left:733px;top:-100px;width:50px;height:1550px;box-sizing:border-box;background:#ffffff;transform:skewX(-16deg)"></div>
</div>
</div>
<div data-picture-slot style="position:absolute;left:151px;top:652px;width:777px;height:528px;background:linear-gradient(#8a91a5,#343a4c);display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;">Photo</div>
<div style="position:absolute;left:0px;top:1180px;width:1080px;height:170px;box-sizing:border-box;background:#06122e;"></div>
<div class="z" style="position:absolute;left:80px;top:60px;width:920px;height:562px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:30px;line-height:1.15;color:#ffd000;letter-spacing:6px;">[CLUB NAME]</div>
<div class="x" style="font-family:'Anton',sans-serif;font-size:175px;line-height:1.12;color:#ffffff;white-space:nowrap">WELCOME<br>[PLAYER]</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:50px;line-height:1.15;color:#ffd000;font-weight:800">New signing</div>
</div>
<div class="z" style="position:absolute;left:80px;top:1190px;width:920px;height:150px;display:flex;flex-direction:column;justify-content:center">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:36px;line-height:1.45;color:#ffffff;font-weight:800">Season 2027<br>#[00] · [Position]</div>
</div>`
  },
  {
    id: "ep-99-radio-breakfast",
    code: "99",
    name: "Radio Breakfast Show",
    fullLabel: "99. Radio Breakfast Show",
    category: "Music & Nightlife",
    formatLabel: "1:1",
    width: 1080,
    height: 1080,
    background: "#ff5a1f",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:0;top:543px;width:1080px;height:537px;overflow:hidden">
<div style="position:absolute;left:0;top:-543px">
<div style="position:absolute;left:306px;top:256px;width:971px;height:971px;box-sizing:border-box;background:#2a1060;border-radius:50%"></div>
<div style="position:absolute;left:-82px;top:594px;width:679px;height:679px;box-sizing:border-box;background:#ffd23f;border-radius:50%"></div>
</div>
</div>
<div data-picture-slot style="position:absolute;left:151px;top:548px;width:777px;height:362px;background:linear-gradient(#8a91a5,#343a4c);display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;border-radius:388px 388px 0 0">Photo</div>
<div style="position:absolute;left:0px;top:910px;width:1080px;height:170px;box-sizing:border-box;background:#ff5a1f;"></div>
<div class="z" style="position:absolute;left:80px;top:60px;width:920px;height:458px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:30px;line-height:1.15;color:#2a1060;letter-spacing:6px;">[STATION] FM</div>
<div class="x" style="font-family:'Anton',sans-serif;font-size:129px;line-height:1.12;color:#ffffff;white-space:nowrap">WAKE UP<br>SHOW</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:50px;line-height:1.15;color:#2a1060;font-weight:800">With [Presenter]</div>
</div>
<div class="z" style="position:absolute;left:80px;top:920px;width:920px;height:150px;display:flex;flex-direction:column;justify-content:center">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:36px;line-height:1.45;color:#ffffff;font-weight:800">Weekdays 06:00 – 09:00</div>
</div>`
  },
  {
    id: "ep-100-netball-final",
    code: "100",
    name: "Netball Final",
    fullLabel: "100. Netball Final",
    category: "Stories",
    formatLabel: "9:16",
    width: 1080,
    height: 1920,
    background: "#c6f432",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:0;top:788px;width:1080px;height:1132px;overflow:hidden">
<div style="position:absolute;left:0;top:-788px">
<div style="position:absolute;left:244px;top:763px;width:777px;height:987px;box-sizing:border-box;background:#4a0d5f;clip-path:polygon(16% 0,100% 0,84% 100%,0 100%)"></div>
</div>
</div>
<div data-picture-slot style="position:absolute;left:151px;top:793px;width:777px;height:957px;background:linear-gradient(#8a91a5,#343a4c);display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;clip-path:polygon(16% 0,100% 0,84% 100%,0 100%)">Photo</div>
<div style="position:absolute;left:0px;top:1750px;width:1080px;height:170px;box-sizing:border-box;background:#c6f432;"></div>
<div class="z" style="position:absolute;left:80px;top:60px;width:920px;height:703px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:30px;line-height:1.15;color:#151515;letter-spacing:6px;">GRAND FINAL</div>
<div class="x" style="font-family:'Anton',sans-serif;font-size:238px;line-height:1.12;color:#151515;white-space:nowrap">NETBALL<br>FINAL</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:50px;line-height:1.15;color:#151515;font-weight:800">[Team A] vs [Team B]</div>
</div>
<div class="z" style="position:absolute;left:80px;top:1760px;width:920px;height:150px;display:flex;flex-direction:column;justify-content:center">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:36px;line-height:1.45;color:#151515;font-weight:800">Saturday 18 September · 14:00<br>[Courts] · R[00]</div>
</div>`
  },
  {
    id: "ep-101-food-festival",
    code: "101",
    name: "Food Festival",
    fullLabel: "101. Food Festival",
    category: "Celebrations",
    formatLabel: "A3",
    width: 1240,
    height: 1754,
    background: "#0f4d3a",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:0;top:802px;width:1240px;height:952px;overflow:hidden">
<div style="position:absolute;left:0;top:-802px">
<div style="position:absolute;left:351px;top:473px;width:1115px;height:1115px;box-sizing:border-box;background:#ff7a2f;border-radius:50%"></div>
<div style="position:absolute;left:-94px;top:1196px;width:780px;height:780px;box-sizing:border-box;background:#ffcf3f;border-radius:50%"></div>
</div>
</div>
<div data-picture-slot style="position:absolute;left:173px;top:808px;width:892px;height:751px;background:linear-gradient(#8a91a5,#343a4c);display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;border-radius:446px 446px 0 0">Photo</div>
<div style="position:absolute;left:0px;top:1559px;width:1240px;height:195px;box-sizing:border-box;background:#0f4d3a;"></div>
<div class="z" style="position:absolute;left:91px;top:68px;width:1058px;height:705px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:34px;line-height:1.15;color:#ff7a2f;letter-spacing:6px;">TASTE THE CITY</div>
<div class="x" style="font-family:'Anton',sans-serif;font-size:228px;line-height:1.12;color:#ffffff;white-space:nowrap">FOOD<br>FESTIVAL</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:57px;line-height:1.15;color:#ff7a2f;font-weight:800">40 stalls · Live music</div>
</div>
<div class="z" style="position:absolute;left:91px;top:1571px;width:1058px;height:172px;display:flex;flex-direction:column;justify-content:center">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:41px;line-height:1.45;color:#ffffff;font-weight:800">9 October · 11:00<br>[Park] · Entry R[00]</div>
</div>`
  },
  {
    id: "ep-102-gaming-tournament",
    code: "102",
    name: "Gaming Tournament",
    fullLabel: "102. Gaming Tournament",
    category: "Business & Sports",
    formatLabel: "16:9",
    width: 1920,
    height: 1080,
    background: "#0d0620",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:1073px;top:118px;width:78px;height:1080px;box-sizing:border-box;background:#00e5c3;opacity:.55"></div>
<div style="position:absolute;left:1178px;top:233px;width:78px;height:1080px;box-sizing:border-box;background:#9d6bff;opacity:.55"></div>
<div style="position:absolute;left:1282px;top:348px;width:78px;height:1080px;box-sizing:border-box;background:#00e5c3;opacity:.55"></div>
<div style="position:absolute;left:1386px;top:118px;width:78px;height:1080px;box-sizing:border-box;background:#9d6bff;opacity:.55"></div>
<div style="position:absolute;left:1491px;top:233px;width:78px;height:1080px;box-sizing:border-box;background:#00e5c3;opacity:.55"></div>
<div style="position:absolute;left:1595px;top:348px;width:78px;height:1080px;box-sizing:border-box;background:#9d6bff;opacity:.55"></div>
<div style="position:absolute;left:1699px;top:118px;width:78px;height:1080px;box-sizing:border-box;background:#00e5c3;opacity:.55"></div>
<div style="position:absolute;left:1804px;top:233px;width:78px;height:1080px;box-sizing:border-box;background:#9d6bff;opacity:.55"></div>
<div data-picture-slot style="position:absolute;left:1152px;top:118px;width:652px;height:961px;background:linear-gradient(#8a91a5,#343a4c);display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;">Photo</div>
<div class="z" style="position:absolute;left:80px;top:70px;width:960px;height:940px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:30px;line-height:1.15;color:#9d6bff;letter-spacing:6px;">[ORGANISER] ESPORTS</div>
<div class="x" style="font-family:'Anton',sans-serif;font-size:206px;line-height:1.12;color:#ffffff;white-space:nowrap">GAME<br>ON</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:50px;line-height:1.15;color:#9d6bff;font-weight:800">Prize pool R[00 000]</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:36px;line-height:1.45;color:#ffffff;font-weight:800">23 October · [Venue]<br>Register at [link]</div>
</div>`
  },
  {
    id: "ep-103-election-debate",
    code: "103",
    name: "Election Debate",
    fullLabel: "103. Election Debate",
    category: "Community & Faith",
    formatLabel: "16:9",
    width: 1280,
    height: 720,
    background: "#0a2a6b",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:820px;top:59px;width:435px;height:660px;box-sizing:border-box;background:#e02434;clip-path:polygon(16% 0,100% 0,84% 100%,0 100%)"></div>
<div data-picture-slot style="position:absolute;left:768px;top:79px;width:435px;height:640px;background:linear-gradient(#8a91a5,#343a4c);display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;clip-path:polygon(16% 0,100% 0,84% 100%,0 100%)">Photo</div>
<div class="z" style="position:absolute;left:64px;top:46px;width:640px;height:628px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:20px;line-height:1.15;color:#ffffff;letter-spacing:6px;">SPECIAL BROADCAST</div>
<div class="x" style="font-family:'Anton',sans-serif;font-size:138px;line-height:1.12;color:#ffffff;white-space:nowrap">THE<br>DEBATE</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:33px;line-height:1.15;color:#ffffff;font-weight:800">[Topic of the night]</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:24px;line-height:1.45;color:#ffffff;font-weight:800">Live 20:00 · [Channel]</div>
</div>`
  },
  {
    id: "ep-104-we-are-hiring",
    code: "104",
    name: "We Are Hiring",
    fullLabel: "104. We Are Hiring",
    category: "Business & Sports",
    formatLabel: "4:5",
    width: 1080,
    height: 1350,
    background: "#111318",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:0;top:647px;width:1080px;height:703px;overflow:hidden">
<div style="position:absolute;left:0;top:-647px">
<div style="position:absolute;left:57px;top:652px;width:93px;height:1350px;box-sizing:border-box;background:#ffb300;opacity:.55"></div>
<div style="position:absolute;left:182px;top:715px;width:93px;height:1350px;box-sizing:border-box;background:#2f6bff;opacity:.55"></div>
<div style="position:absolute;left:306px;top:778px;width:93px;height:1350px;box-sizing:border-box;background:#ffb300;opacity:.55"></div>
<div style="position:absolute;left:430px;top:652px;width:93px;height:1350px;box-sizing:border-box;background:#2f6bff;opacity:.55"></div>
<div style="position:absolute;left:555px;top:715px;width:93px;height:1350px;box-sizing:border-box;background:#ffb300;opacity:.55"></div>
<div style="position:absolute;left:679px;top:778px;width:93px;height:1350px;box-sizing:border-box;background:#2f6bff;opacity:.55"></div>
<div style="position:absolute;left:803px;top:652px;width:93px;height:1350px;box-sizing:border-box;background:#ffb300;opacity:.55"></div>
<div style="position:absolute;left:928px;top:715px;width:93px;height:1350px;box-sizing:border-box;background:#2f6bff;opacity:.55"></div>
</div>
</div>
<div data-picture-slot style="position:absolute;left:151px;top:652px;width:777px;height:528px;background:linear-gradient(#8a91a5,#343a4c);display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;">Photo</div>
<div style="position:absolute;left:0px;top:1180px;width:1080px;height:170px;box-sizing:border-box;background:#111318;"></div>
<div class="z" style="position:absolute;left:80px;top:60px;width:920px;height:562px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:30px;line-height:1.15;color:#2f6bff;letter-spacing:6px;">JOIN OUR TEAM</div>
<div class="x" style="font-family:'Anton',sans-serif;font-size:175px;line-height:1.12;color:#ffffff;white-space:nowrap">WE ARE<br>HIRING</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:50px;line-height:1.15;color:#2f6bff;font-weight:800">[Job title]</div>
</div>
<div class="z" style="position:absolute;left:80px;top:1190px;width:920px;height:150px;display:flex;flex-direction:column;justify-content:center">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:36px;line-height:1.45;color:#ffffff;font-weight:800">Apply by [date]<br>[Email or link]</div>
</div>`
  },
  {
    id: "ep-105-tourism-banner",
    code: "105",
    name: "Tourism Banner",
    fullLabel: "105. Tourism Banner",
    category: "Celebrations",
    formatLabel: "16:9",
    width: 1920,
    height: 600,
    background: "#007a8c",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:1282px;top:-178px;width:815px;height:815px;box-sizing:border-box;background:#ffb000;border-radius:50%"></div>
<div style="position:absolute;left:956px;top:192px;width:570px;height:570px;box-sizing:border-box;background:#ff5c6c;border-radius:50%"></div>
<div data-picture-slot style="position:absolute;left:1152px;top:66px;width:652px;height:534px;background:linear-gradient(#8a91a5,#343a4c);display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;border-radius:326px 326px 0 0">Photo</div>
<div class="z" style="position:absolute;left:64px;top:43px;width:960px;height:514px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:18px;line-height:1.15;color:#ffb000;letter-spacing:6px;">VISIT [REGION]</div>
<div class="x" style="font-family:'Anton',sans-serif;font-size:113px;line-height:1.12;color:#ffffff;white-space:nowrap">GO<br>EXPLORE</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:31px;line-height:1.15;color:#ffb000;font-weight:800">Weekend packages</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:22px;line-height:1.45;color:#ffffff;font-weight:800">From R[000] · [Website]</div>
</div>`
  },
  {
    id: "ep-106-matric-results",
    code: "106",
    name: "Matric Results",
    fullLabel: "106. Matric Results",
    category: "Community & Faith",
    formatLabel: "1:1",
    width: 1080,
    height: 1080,
    background: "#4b0f1f",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:0;top:543px;width:1080px;height:537px;overflow:hidden">
<div style="position:absolute;left:0;top:-543px">
<div style="position:absolute;left:228px;top:-100px;width:432px;height:1280px;box-sizing:border-box;background:#e8b54a;transform:skewX(-16deg)"></div>
<div style="position:absolute;left:733px;top:-100px;width:50px;height:1280px;box-sizing:border-box;background:#ffffff;transform:skewX(-16deg)"></div>
</div>
</div>
<div data-picture-slot style="position:absolute;left:151px;top:548px;width:777px;height:362px;background:linear-gradient(#8a91a5,#343a4c);display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;">Photo</div>
<div style="position:absolute;left:0px;top:910px;width:1080px;height:170px;box-sizing:border-box;background:#4b0f1f;"></div>
<div class="z" style="position:absolute;left:80px;top:60px;width:920px;height:458px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:30px;line-height:1.15;color:#e8b54a;letter-spacing:6px;">[SCHOOL NAME]</div>
<div class="x" style="font-family:'Anton',sans-serif;font-size:129px;line-height:1.12;color:#ffffff;white-space:nowrap">CLASS OF<br>2026</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:50px;line-height:1.15;color:#e8b54a;font-weight:800">[00]% pass rate</div>
</div>
<div class="z" style="position:absolute;left:80px;top:920px;width:920px;height:150px;display:flex;flex-direction:column;justify-content:center">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:36px;line-height:1.45;color:#ffffff;font-weight:800">Well done, learners</div>
</div>`
  },
  {
    id: "ep-107-motor-racing",
    code: "107",
    name: "Motor Racing",
    fullLabel: "107. Motor Racing",
    category: "Business & Sports",
    formatLabel: "16:9",
    width: 1920,
    height: 1080,
    background: "#0b0b0b",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:1230px;top:88px;width:652px;height:991px;box-sizing:border-box;background:#ff2b1f;clip-path:polygon(16% 0,100% 0,84% 100%,0 100%)"></div>
<div data-picture-slot style="position:absolute;left:1152px;top:118px;width:652px;height:961px;background:linear-gradient(#8a91a5,#343a4c);display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;clip-path:polygon(16% 0,100% 0,84% 100%,0 100%)">Photo</div>
<div class="z" style="position:absolute;left:80px;top:70px;width:960px;height:940px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:30px;line-height:1.15;color:#ffffff;letter-spacing:6px;">ROUND [00]</div>
<div class="x" style="font-family:'Anton',sans-serif;font-size:206px;line-height:1.12;color:#ffffff;white-space:nowrap">RACE<br>DAY</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:50px;line-height:1.15;color:#ffffff;font-weight:800">Lights out at 14:00</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:36px;line-height:1.45;color:#ffffff;font-weight:800">6 November · [Raceway]<br>Tickets R[000]</div>
</div>`
  },
  {
    id: "ep-108-charity-run",
    code: "108",
    name: "Charity Run",
    fullLabel: "108. Charity Run",
    category: "Stories",
    formatLabel: "9:16",
    width: 1080,
    height: 1920,
    background: "#2435c9",
    photoSlotsCount: 1,
    innerHtml: `<div style="position:absolute;left:0;top:812px;width:1080px;height:1108px;overflow:hidden">
<div style="position:absolute;left:0;top:-812px">
<div style="position:absolute;left:306px;top:525px;width:971px;height:971px;box-sizing:border-box;background:#ff4fa0;border-radius:50%"></div>
<div style="position:absolute;left:-82px;top:1434px;width:679px;height:679px;box-sizing:border-box;background:#3fe0c5;border-radius:50%"></div>
</div>
</div>
<div data-picture-slot style="position:absolute;left:151px;top:817px;width:777px;height:933px;background:linear-gradient(#8a91a5,#343a4c);display:flex;align-items:center;justify-content:center;font:28px Archivo,sans-serif;color:#fff;border-radius:388px 388px 0 0">Photo</div>
<div style="position:absolute;left:0px;top:1750px;width:1080px;height:170px;box-sizing:border-box;background:#2435c9;"></div>
<div class="z" style="position:absolute;left:80px;top:60px;width:920px;height:727px;display:flex;flex-direction:column;justify-content:space-between">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:30px;line-height:1.15;color:#ff4fa0;letter-spacing:6px;">RUN FOR [CAUSE]</div>
<div class="x" style="font-family:'Anton',sans-serif;font-size:249px;line-height:1.12;color:#ffffff;white-space:nowrap">EVERY<br>STEP</div>
<div class="x" style="font-family:'Archivo',sans-serif;font-size:50px;line-height:1.15;color:#ff4fa0;font-weight:800">5 km and 10 km</div>
</div>
<div class="z" style="position:absolute;left:80px;top:1760px;width:920px;height:150px;display:flex;flex-direction:column;justify-content:center">
<div class="x" style="font-family:'Archivo',sans-serif;font-size:36px;line-height:1.45;color:#ffffff;font-weight:800">13 November · 07:00<br>[Start point] · R[00]</div>
</div>`
  }
];

export function buildEventPosterStandaloneHtml(
  poster: EventPosterItem,
  innerHtmlOverride?: string,
  backgroundOverride?: string
): string {
  const safeTitle = poster.fullLabel.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const bg = backgroundOverride ?? poster.background;
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${safeTitle} · DRIX Event Poster</title>
<link rel="stylesheet" href="${EVENT_POSTERS_GOOGLE_FONTS_URL}">
<style>body{margin:0;background:#111;display:flex;align-items:center;justify-content:center;min-height:100vh}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style>
</head>
<body>
<div style="position:relative;width:${poster.width}px;height:${poster.height}px;overflow:hidden;background:${bg}">${innerHtmlOverride ?? poster.innerHtml}</div>
</body>
</html>`;
}
