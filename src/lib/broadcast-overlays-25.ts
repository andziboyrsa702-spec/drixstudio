/**
 * DRIX STUDIO — 25 Exact Broadcast Graphics Overlays (1920×1080 transparent)
 * Preserves every exact coordinate, color, typography, wipe animation & markup verbatim.
 *
 * Categories:
 *   - News (6): o1, o2, o15, o16, o17, o18
 *   - Football (7): o3, o4, o5, o6, o7, o8, o9
 *   - Corporate (1): o10
 *   - Weather (4): o11, o12, o13, o14
 *   - Podcast (3): o19, o20, o21
 *   - Church (4): o22, o23, o24, o25
 */

export type BroadcastOverlayCategory =
  | "News"
  | "Football"
  | "Corporate"
  | "Weather"
  | "Podcast"
  | "Church";

export type BroadcastOverlayItem = {
  id: string;
  code: string;
  name: string;
  fullLabel: string;
  category: BroadcastOverlayCategory;
  width: number;
  height: number;
  stageHtml: string;
};

export const BROADCAST_OVERLAY_CATEGORIES: BroadcastOverlayCategory[] = [
  "News",
  "Football",
  "Corporate",
  "Weather",
  "Podcast",
  "Church"
];

export const BROADCAST_OVERLAY_GOOGLE_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Roboto+Condensed:wght@700&display=swap";

export const BROADCAST_OVERLAYS_25: BroadcastOverlayItem[] = [
  {
    "id": "o1",
    "code": "O1",
    "name": "News strap and ticker",
    "fullLabel": "01. News strap and ticker",
    "category": "News",
    "width": 1920,
    "height": 1080,
    "stageHtml": "<div style=\"left:1700px;top:60px;width:150px;height:54px;background:#c8102e;color:#fff;font-size:30px;justify-content:center;padding:0 20px;\">[NET]</div><div style=\"left:1700px;top:114px;width:150px;height:38px;background:#111318;color:#fff;font-size:24px;justify-content:center;padding:0 20px;\">19:00</div><div style=\"left:96px;top:820px;width:260px;height:48px;background:#c8102e;color:#fff;font-size:28px;justify-content:flex-start;padding:0 20px;\">TOP STORY</div><div style=\"left:96px;top:868px;width:1400px;height:80px;background:#fff;color:#111318;font-size:48px;justify-content:flex-start;padding:0 20px;\">Heavy rain expected across the province this weekend</div><div style=\"left:96px;top:948px;width:1400px;height:48px;background:#111318;color:#fff;font-size:28px;justify-content:flex-start;padding:0 20px;\">Residents in low-lying areas urged to stay alert</div><div style=\"left:0px;top:1024px;width:1920px;height:56px;background:#002f6c;color:#fff;font-size:30px;justify-content:flex-start;padding:0 20px;\"></div><div style=\"left:0px;top:1024px;width:200px;height:56px;background:#ffb612;color:#111318;font-size:28px;justify-content:center;padding:0 20px;\">LATEST</div><div style=\"left:220px;top:1024px;width:1600px;height:56px;background:transparent;color:#fff;font-size:26px;justify-content:flex-start;padding:0 20px;\">Taxi fares under review  ■  Matric results due next month  ■  Markets close higher</div>"
  },
  {
    "id": "o2",
    "code": "O2",
    "name": "Breaking news",
    "fullLabel": "02. Breaking news",
    "category": "News",
    "width": 1920,
    "height": 1080,
    "stageHtml": "<div style=\"left:1700px;top:60px;width:150px;height:54px;background:#c8102e;color:#fff;font-size:30px;justify-content:center;padding:0 20px;\">[NET]</div><div style=\"left:1700px;top:114px;width:150px;height:38px;background:#111318;color:#fff;font-size:24px;justify-content:center;padding:0 20px;\">19:00</div><div style=\"left:96px;top:850px;width:460px;height:62px;background:#fff;color:#c8102e;font-size:44px;justify-content:flex-start;padding:0 20px;\">BREAKING NEWS</div><div style=\"left:96px;top:912px;width:1728px;height:100px;background:#c8102e;color:#fff;font-size:58px;justify-content:flex-start;padding:0 28px;\">Power restored after overnight outage</div><div style=\"left:96px;top:1012px;width:1728px;height:12px;background:#111318;color:#fff;font-size:30px;justify-content:flex-start;padding:0 20px;\"></div>"
  },
  {
    "id": "o3",
    "code": "O3",
    "name": "Football scorebug",
    "fullLabel": "03. Football scorebug",
    "category": "Football",
    "width": 1920,
    "height": 1080,
    "stageHtml": "<div style=\"left:70px;top:60px;width:8px;height:56px;background:#ffb612;color:#fff;font-size:30px;justify-content:flex-start;padding:0 20px;\"></div><div style=\"left:78px;top:60px;width:120px;height:56px;background:#fff;color:#111318;font-size:34px;justify-content:center;padding:0 20px;\">RIV</div><div style=\"left:198px;top:60px;width:66px;height:56px;background:#2d0a4e;color:#fff;font-size:38px;justify-content:center;padding:0 20px;\">2</div><div style=\"left:264px;top:60px;width:66px;height:56px;background:#2d0a4e;color:#fff;font-size:38px;justify-content:center;padding:0 20px;border-left:2px solid #ffffff55;\">1</div><div style=\"left:330px;top:60px;width:120px;height:56px;background:#fff;color:#111318;font-size:34px;justify-content:center;padding:0 20px;\">HIG</div><div style=\"left:450px;top:60px;width:8px;height:56px;background:#007a4d;color:#fff;font-size:30px;justify-content:flex-start;padding:0 20px;\"></div><div style=\"left:458px;top:60px;width:126px;height:56px;background:#d6ff3f;color:#111318;font-size:30px;justify-content:center;padding:0 20px;\">67:12</div>"
  },
  {
    "id": "o4",
    "code": "O4",
    "name": "Goal strap",
    "fullLabel": "04. Goal strap",
    "category": "Football",
    "width": 1920,
    "height": 1080,
    "stageHtml": "<div style=\"left:560px;top:850px;width:140px;height:120px;background:#d6ff3f;color:#2d0a4e;font-size:44px;justify-content:center;padding:0 20px;\">GOAL</div><div style=\"left:700px;top:850px;width:660px;height:72px;background:#2d0a4e;color:#fff;font-size:46px;justify-content:flex-start;padding:0 20px;\">T. MOKOENA <b>64’</b></div><div style=\"left:700px;top:922px;width:660px;height:48px;background:#fff;color:#2d0a4e;font-size:28px;justify-content:flex-start;padding:0 20px;\">Riverside FC 2–1 Highveld City</div>"
  },
  {
    "id": "o5",
    "code": "O5",
    "name": "Substitution",
    "fullLabel": "05. Substitution",
    "category": "Football",
    "width": 1920,
    "height": 1080,
    "stageHtml": "<div style=\"left:96px;top:830px;width:520px;height:48px;background:#111318;color:#fff;font-size:26px;justify-content:flex-start;padding:0 20px;\">SUBSTITUTION · RIVERSIDE FC</div><div style=\"left:96px;top:878px;width:90px;height:70px;background:#007a4d;color:#fff;font-size:30px;justify-content:center;padding:0 20px;\">▲</div><div style=\"left:186px;top:878px;width:430px;height:70px;background:#fff;color:#111318;font-size:38px;justify-content:flex-start;padding:0 20px;\">14&emsp;S. DLAMINI</div><div style=\"left:96px;top:948px;width:90px;height:70px;background:#c8102e;color:#fff;font-size:30px;justify-content:center;padding:0 20px;\">▼</div><div style=\"left:186px;top:948px;width:430px;height:70px;background:#eceef1;color:#111318;font-size:38px;justify-content:flex-start;padding:0 20px;\">9&emsp;K. NAIDOO</div>"
  },
  {
    "id": "o6",
    "code": "O6",
    "name": "Starting line-up",
    "fullLabel": "06. Starting line-up",
    "category": "Football",
    "width": 1920,
    "height": 1080,
    "stageHtml": "<div style=\"left:120px;top:90px;width:640px;height:110px;background:#2d0a4e;color:#fff;font-size:58px;justify-content:flex-start;padding:0 32px;\">RIVERSIDE FC</div><div style=\"left:120px;top:200px;width:640px;height:44px;background:#d6ff3f;color:#2d0a4e;font-size:26px;justify-content:flex-start;padding:0 32px;\">STARTING XI · 4-3-3</div><div style=\"left:120px;top:244px;width:640px;height:64px;background:#fff;color:#111318;font-size:34px;justify-content:flex-start;padding:0 32px;\">1&emsp;Khumalo</div><div style=\"left:120px;top:310px;width:640px;height:64px;background:#eceef1;color:#111318;font-size:34px;justify-content:flex-start;padding:0 32px;\">2&emsp;Botha</div><div style=\"left:120px;top:376px;width:640px;height:64px;background:#fff;color:#111318;font-size:34px;justify-content:flex-start;padding:0 32px;\">4&emsp;Sithole</div><div style=\"left:120px;top:442px;width:640px;height:64px;background:#eceef1;color:#111318;font-size:34px;justify-content:flex-start;padding:0 32px;\">5&emsp;Jacobs</div><div style=\"left:120px;top:508px;width:640px;height:64px;background:#fff;color:#111318;font-size:34px;justify-content:flex-start;padding:0 32px;\">3&emsp;Mahlangu</div><div style=\"left:120px;top:574px;width:640px;height:64px;background:#eceef1;color:#111318;font-size:34px;justify-content:flex-start;padding:0 32px;\">6&emsp;Pillay</div><div style=\"left:120px;top:640px;width:640px;height:64px;background:#fff;color:#111318;font-size:34px;justify-content:flex-start;padding:0 32px;\">8&emsp;Ndlovu</div><div style=\"left:120px;top:706px;width:640px;height:64px;background:#eceef1;color:#111318;font-size:34px;justify-content:flex-start;padding:0 32px;\">10&emsp;Mokoena</div><div style=\"left:120px;top:772px;width:640px;height:64px;background:#fff;color:#111318;font-size:34px;justify-content:flex-start;padding:0 32px;\">7&emsp;Van Wyk</div><div style=\"left:120px;top:838px;width:640px;height:64px;background:#eceef1;color:#111318;font-size:34px;justify-content:flex-start;padding:0 32px;\">9&emsp;Naidoo</div><div style=\"left:120px;top:904px;width:640px;height:64px;background:#fff;color:#111318;font-size:34px;justify-content:flex-start;padding:0 32px;\">11&emsp;Baloyi</div>"
  },
  {
    "id": "o7",
    "code": "O7",
    "name": "Full-time result",
    "fullLabel": "07. Full-time result",
    "category": "Football",
    "width": 1920,
    "height": 1080,
    "stageHtml": "<div style=\"left:360px;top:760px;width:1200px;height:54px;background:#111318;color:#fff;font-size:30px;justify-content:center;padding:0 20px;\">FULL TIME</div><div style=\"left:360px;top:814px;width:430px;height:120px;background:#fff;color:#111318;font-size:48px;justify-content:flex-end;padding:0 30px;\">RIVERSIDE FC</div><div style=\"left:790px;top:814px;width:340px;height:120px;background:#2d0a4e;color:#fff;font-size:76px;justify-content:center;padding:0 20px;\">2&emsp;–&emsp;1</div><div style=\"left:1130px;top:814px;width:430px;height:120px;background:#fff;color:#111318;font-size:48px;justify-content:flex-start;padding:0 30px;\">HIGHVELD CITY</div><div style=\"left:360px;top:934px;width:1200px;height:48px;background:#eceef1;color:#111318;font-size:26px;justify-content:center;padding:0 20px;\">Mokoena 12’, 64’&emsp;|&emsp;Adams 41’</div>"
  },
  {
    "id": "o8",
    "code": "O8",
    "name": "Match statistics",
    "fullLabel": "08. Match statistics",
    "category": "Football",
    "width": 1920,
    "height": 1080,
    "stageHtml": "<div style=\"left:460px;top:200px;width:1000px;height:90px;background:#2d0a4e;color:#fff;font-size:48px;justify-content:center;padding:0 20px;\">MATCH STATS</div><div style=\"left:460px;top:290px;width:500px;height:56px;background:#ffb612;color:#111318;font-size:30px;justify-content:flex-start;padding:0 20px;\">RIVERSIDE</div><div style=\"left:960px;top:290px;width:500px;height:56px;background:#007a4d;color:#fff;font-size:30px;justify-content:flex-end;padding:0 20px;\">HIGHVELD</div><div style=\"left:460px;top:346px;width:1000px;height:120px;background:#fff;color:#111318;font-size:30px;justify-content:center;padding:0 20px;align-items:flex-start;padding-top:14px;border-bottom:2px solid #ccc;\">Possession %</div><div style=\"left:490px;top:358px;width:120px;height:50px;background:transparent;color:#111318;font-size:48px;justify-content:flex-start;padding:0 0px;\">58</div><div style=\"left:1310px;top:358px;width:120px;height:50px;background:transparent;color:#111318;font-size:48px;justify-content:flex-end;padding:0 0px;\">42</div><div style=\"left:490px;top:424px;width:545px;height:14px;background:#2d0a4e;color:#fff;font-size:30px;justify-content:flex-start;padding:0 0px;\"></div><div style=\"left:1035px;top:424px;width:395px;height:14px;background:#007a4d;color:#fff;font-size:30px;justify-content:flex-start;padding:0 0px;\"></div><div style=\"left:460px;top:466px;width:1000px;height:120px;background:#fff;color:#111318;font-size:30px;justify-content:center;padding:0 20px;align-items:flex-start;padding-top:14px;border-bottom:2px solid #ccc;\">Shots</div><div style=\"left:490px;top:478px;width:120px;height:50px;background:transparent;color:#111318;font-size:48px;justify-content:flex-start;padding:0 0px;\">14</div><div style=\"left:1310px;top:478px;width:120px;height:50px;background:transparent;color:#111318;font-size:48px;justify-content:flex-end;padding:0 0px;\">9</div><div style=\"left:490px;top:544px;width:572px;height:14px;background:#2d0a4e;color:#fff;font-size:30px;justify-content:flex-start;padding:0 0px;\"></div><div style=\"left:1062px;top:544px;width:368px;height:14px;background:#007a4d;color:#fff;font-size:30px;justify-content:flex-start;padding:0 0px;\"></div><div style=\"left:460px;top:586px;width:1000px;height:120px;background:#fff;color:#111318;font-size:30px;justify-content:center;padding:0 20px;align-items:flex-start;padding-top:14px;border-bottom:2px solid #ccc;\">Corners</div><div style=\"left:490px;top:598px;width:120px;height:50px;background:transparent;color:#111318;font-size:48px;justify-content:flex-start;padding:0 0px;\">6</div><div style=\"left:1310px;top:598px;width:120px;height:50px;background:transparent;color:#111318;font-size:48px;justify-content:flex-end;padding:0 0px;\">3</div><div style=\"left:490px;top:664px;width:626px;height:14px;background:#2d0a4e;color:#fff;font-size:30px;justify-content:flex-start;padding:0 0px;\"></div><div style=\"left:1116px;top:664px;width:314px;height:14px;background:#007a4d;color:#fff;font-size:30px;justify-content:flex-start;padding:0 0px;\"></div><div style=\"left:460px;top:706px;width:1000px;height:120px;background:#fff;color:#111318;font-size:30px;justify-content:center;padding:0 20px;align-items:flex-start;padding-top:14px;border-bottom:2px solid #ccc;\">Fouls</div><div style=\"left:490px;top:718px;width:120px;height:50px;background:transparent;color:#111318;font-size:48px;justify-content:flex-start;padding:0 0px;\">11</div><div style=\"left:1310px;top:718px;width:120px;height:50px;background:transparent;color:#111318;font-size:48px;justify-content:flex-end;padding:0 0px;\">15</div><div style=\"left:490px;top:784px;width:397px;height:14px;background:#2d0a4e;color:#fff;font-size:30px;justify-content:flex-start;padding:0 0px;\"></div><div style=\"left:887px;top:784px;width:543px;height:14px;background:#007a4d;color:#fff;font-size:30px;justify-content:flex-start;padding:0 0px;\"></div>"
  },
  {
    "id": "o9",
    "code": "O9",
    "name": "League table",
    "fullLabel": "09. League table",
    "category": "Football",
    "width": 1920,
    "height": 1080,
    "stageHtml": "<div style=\"left:360px;top:190px;width:1200px;height:100px;background:#002f6c;color:#fff;font-size:50px;justify-content:flex-start;padding:0 30px;\">LEAGUE STANDINGS</div><div style=\"left:360px;top:290px;width:1200px;height:50px;background:#ffb612;color:#111318;font-size:26px;justify-content:flex-start;padding:0 130px;\">TEAM</div><div style=\"left:1260px;top:290px;width:120px;height:50px;background:transparent;color:#111318;font-size:26px;justify-content:center;padding:0 20px;\">P</div><div style=\"left:1400px;top:290px;width:140px;height:50px;background:transparent;color:#111318;font-size:26px;justify-content:center;padding:0 20px;\">PTS</div><div style=\"left:360px;top:340px;width:1200px;height:84px;background:#fff;color:#111318;font-size:38px;justify-content:flex-start;padding:0 130px;\">Riverside FC</div><div style=\"left:360px;top:340px;width:100px;height:84px;background:#002f6c;color:#fff;font-size:36px;justify-content:center;padding:0 20px;\">1</div><div style=\"left:1260px;top:340px;width:120px;height:84px;background:transparent;color:#111318;font-size:36px;justify-content:center;padding:0 20px;\">18</div><div style=\"left:1400px;top:340px;width:140px;height:84px;background:transparent;color:#111318;font-size:42px;justify-content:center;padding:0 20px;\">39</div><div style=\"left:360px;top:426px;width:1200px;height:84px;background:#eceef1;color:#111318;font-size:38px;justify-content:flex-start;padding:0 130px;\">Highveld City</div><div style=\"left:360px;top:426px;width:100px;height:84px;background:#002f6c;color:#fff;font-size:36px;justify-content:center;padding:0 20px;\">2</div><div style=\"left:1260px;top:426px;width:120px;height:84px;background:transparent;color:#111318;font-size:36px;justify-content:center;padding:0 20px;\">18</div><div style=\"left:1400px;top:426px;width:140px;height:84px;background:transparent;color:#111318;font-size:42px;justify-content:center;padding:0 20px;\">35</div><div style=\"left:360px;top:512px;width:1200px;height:84px;background:#fff;color:#111318;font-size:38px;justify-content:flex-start;padding:0 130px;\">Coastal United</div><div style=\"left:360px;top:512px;width:100px;height:84px;background:#002f6c;color:#fff;font-size:36px;justify-content:center;padding:0 20px;\">3</div><div style=\"left:1260px;top:512px;width:120px;height:84px;background:transparent;color:#111318;font-size:36px;justify-content:center;padding:0 20px;\">17</div><div style=\"left:1400px;top:512px;width:140px;height:84px;background:transparent;color:#111318;font-size:42px;justify-content:center;padding:0 20px;\">31</div><div style=\"left:360px;top:598px;width:1200px;height:84px;background:#eceef1;color:#111318;font-size:38px;justify-content:flex-start;padding:0 130px;\">Valley Rovers</div><div style=\"left:360px;top:598px;width:100px;height:84px;background:#002f6c;color:#fff;font-size:36px;justify-content:center;padding:0 20px;\">4</div><div style=\"left:1260px;top:598px;width:120px;height:84px;background:transparent;color:#111318;font-size:36px;justify-content:center;padding:0 20px;\">18</div><div style=\"left:1400px;top:598px;width:140px;height:84px;background:transparent;color:#111318;font-size:42px;justify-content:center;padding:0 20px;\">28</div><div style=\"left:360px;top:684px;width:1200px;height:84px;background:#fff;color:#111318;font-size:38px;justify-content:flex-start;padding:0 130px;\">Northern Stars</div><div style=\"left:360px;top:684px;width:100px;height:84px;background:#002f6c;color:#fff;font-size:36px;justify-content:center;padding:0 20px;\">5</div><div style=\"left:1260px;top:684px;width:120px;height:84px;background:transparent;color:#111318;font-size:36px;justify-content:center;padding:0 20px;\">17</div><div style=\"left:1400px;top:684px;width:140px;height:84px;background:transparent;color:#111318;font-size:42px;justify-content:center;padding:0 20px;\">26</div>"
  },
  {
    "id": "o10",
    "code": "O10",
    "name": "Corporate speaker",
    "fullLabel": "10. Corporate speaker",
    "category": "Corporate",
    "width": 1920,
    "height": 1080,
    "stageHtml": "<div style=\"left:96px;top:860px;width:10px;height:130px;background:#007a4d;color:#fff;font-size:30px;justify-content:flex-start;padding:0 20px;\"></div><div style=\"left:106px;top:860px;width:720px;height:78px;background:#fff;color:#111318;font-size:48px;justify-content:flex-start;padding:0 30px;\">Lerato Mabena</div><div style=\"left:106px;top:938px;width:720px;height:52px;background:#111318;color:#fff;font-size:26px;justify-content:flex-start;padding:0 30px;\">Chief Operating Officer · Company name</div><div style=\"left:1530px;top:60px;width:310px;height:64px;background:#fff;color:#111318;font-size:26px;justify-content:center;padding:0 20px;\">ANNUAL SUMMIT 2027</div>"
  },
  {
    "id": "o11",
    "code": "O11",
    "name": "Weather: city now",
    "fullLabel": "11. Weather: city now",
    "category": "Weather",
    "width": 1920,
    "height": 1080,
    "stageHtml": "<div style=\"left:1700px;top:60px;width:150px;height:54px;background:#c8102e;color:#fff;font-size:30px;justify-content:center;padding:0 20px;\">[NET]</div><div style=\"left:1700px;top:114px;width:150px;height:38px;background:#111318;color:#fff;font-size:24px;justify-content:center;padding:0 20px;\">19:00</div><div style=\"left:96px;top:830px;width:420px;height:52px;background:#0077c8;color:#fff;font-size:28px;justify-content:flex-start;padding:0 20px;\">WEATHER NOW</div><div style=\"left:96px;top:882px;width:420px;height:130px;background:#fff;color:#111318;font-size:48px;justify-content:flex-start;padding:0 28px;\">Johannesburg</div><div style=\"left:516px;top:882px;width:210px;height:130px;background:#111318;color:#fff;font-size:80px;justify-content:center;padding:0 20px;\">24°</div><div style=\"left:96px;top:1012px;width:630px;height:44px;background:#eceef1;color:#111318;font-size:24px;justify-content:flex-start;padding:0 20px;\">Partly cloudy · Wind 12 km/h</div>"
  },
  {
    "id": "o12",
    "code": "O12",
    "name": "Weather: national cities",
    "fullLabel": "12. Weather: national cities",
    "category": "Weather",
    "width": 1920,
    "height": 1080,
    "stageHtml": "<div style=\"left:460px;top:200px;width:1000px;height:96px;background:#0077c8;color:#fff;font-size:48px;justify-content:flex-start;padding:0 30px;\">TODAY’S WEATHER</div><div style=\"left:460px;top:296px;width:1000px;height:74px;background:#fff;color:#111318;font-size:36px;justify-content:flex-start;padding:0 30px;\">Johannesburg</div><div style=\"left:1200px;top:296px;width:230px;height:74px;background:transparent;color:#111318;font-size:40px;justify-content:flex-end;padding:0 0px;\">24°</div><div style=\"left:460px;top:372px;width:1000px;height:74px;background:#eceef1;color:#111318;font-size:36px;justify-content:flex-start;padding:0 30px;\">Cape Town</div><div style=\"left:1200px;top:372px;width:230px;height:74px;background:transparent;color:#111318;font-size:40px;justify-content:flex-end;padding:0 0px;\">21°</div><div style=\"left:460px;top:448px;width:1000px;height:74px;background:#fff;color:#111318;font-size:36px;justify-content:flex-start;padding:0 30px;\">Durban</div><div style=\"left:1200px;top:448px;width:230px;height:74px;background:transparent;color:#111318;font-size:40px;justify-content:flex-end;padding:0 0px;\">28°</div><div style=\"left:460px;top:524px;width:1000px;height:74px;background:#eceef1;color:#111318;font-size:36px;justify-content:flex-start;padding:0 30px;\">Polokwane</div><div style=\"left:1200px;top:524px;width:230px;height:74px;background:transparent;color:#111318;font-size:40px;justify-content:flex-end;padding:0 0px;\">27°</div><div style=\"left:460px;top:600px;width:1000px;height:74px;background:#fff;color:#111318;font-size:36px;justify-content:flex-start;padding:0 30px;\">Bloemfontein</div><div style=\"left:1200px;top:600px;width:230px;height:74px;background:transparent;color:#111318;font-size:40px;justify-content:flex-end;padding:0 0px;\">26°</div>"
  },
  {
    "id": "o13",
    "code": "O13",
    "name": "Weather: five days",
    "fullLabel": "13. Weather: five days",
    "category": "Weather",
    "width": 1920,
    "height": 1080,
    "stageHtml": "<div style=\"left:160px;top:600px;width:1600px;height:70px;background:#0077c8;color:#fff;font-size:36px;justify-content:flex-start;padding:0 30px;\">FIVE-DAY FORECAST</div><div style=\"left:160px;top:670px;width:318px;height:70px;background:#111318;color:#fff;font-size:32px;justify-content:center;padding:0 20px;\">MON</div><div style=\"left:160px;top:740px;width:318px;height:150px;background:#fff;color:#111318;font-size:84px;justify-content:center;padding:0 20px;\">26°</div><div style=\"left:160px;top:890px;width:318px;height:60px;background:#eceef1;color:#111318;font-size:28px;justify-content:center;padding:0 20px;\">Low 15°</div><div style=\"left:480px;top:670px;width:318px;height:70px;background:#111318;color:#fff;font-size:32px;justify-content:center;padding:0 20px;\">TUE</div><div style=\"left:480px;top:740px;width:318px;height:150px;background:#fff;color:#111318;font-size:84px;justify-content:center;padding:0 20px;\">24°</div><div style=\"left:480px;top:890px;width:318px;height:60px;background:#eceef1;color:#111318;font-size:28px;justify-content:center;padding:0 20px;\">Low 14°</div><div style=\"left:800px;top:670px;width:318px;height:70px;background:#111318;color:#fff;font-size:32px;justify-content:center;padding:0 20px;\">WED</div><div style=\"left:800px;top:740px;width:318px;height:150px;background:#fff;color:#111318;font-size:84px;justify-content:center;padding:0 20px;\">21°</div><div style=\"left:800px;top:890px;width:318px;height:60px;background:#eceef1;color:#111318;font-size:28px;justify-content:center;padding:0 20px;\">Low 13°</div><div style=\"left:1120px;top:670px;width:318px;height:70px;background:#111318;color:#fff;font-size:32px;justify-content:center;padding:0 20px;\">THU</div><div style=\"left:1120px;top:740px;width:318px;height:150px;background:#fff;color:#111318;font-size:84px;justify-content:center;padding:0 20px;\">23°</div><div style=\"left:1120px;top:890px;width:318px;height:60px;background:#eceef1;color:#111318;font-size:28px;justify-content:center;padding:0 20px;\">Low 12°</div><div style=\"left:1440px;top:670px;width:318px;height:70px;background:#111318;color:#fff;font-size:32px;justify-content:center;padding:0 20px;\">FRI</div><div style=\"left:1440px;top:740px;width:318px;height:150px;background:#fff;color:#111318;font-size:84px;justify-content:center;padding:0 20px;\">27°</div><div style=\"left:1440px;top:890px;width:318px;height:60px;background:#eceef1;color:#111318;font-size:28px;justify-content:center;padding:0 20px;\">Low 15°</div>"
  },
  {
    "id": "o14",
    "code": "O14",
    "name": "Weather: warning",
    "fullLabel": "14. Weather: warning",
    "category": "Weather",
    "width": 1920,
    "height": 1080,
    "stageHtml": "<div style=\"left:96px;top:850px;width:330px;height:148px;background:#ffb612;color:#111318;font-size:36px;justify-content:center;padding:0 20px;\">WEATHER ALERT</div><div style=\"left:426px;top:850px;width:1398px;height:86px;background:#111318;color:#fff;font-size:46px;justify-content:flex-start;padding:0 30px;\">Severe thunderstorms expected this afternoon</div><div style=\"left:426px;top:936px;width:1398px;height:62px;background:#fff;color:#111318;font-size:30px;justify-content:flex-start;padding:0 30px;\">Sample warning · Avoid low-lying roads</div>"
  },
  {
    "id": "o15",
    "code": "O15",
    "name": "News: reporter",
    "fullLabel": "15. News: reporter",
    "category": "News",
    "width": 1920,
    "height": 1080,
    "stageHtml": "<div style=\"left:96px;top:60px;width:120px;height:54px;background:#c8102e;color:#fff;font-size:30px;justify-content:center;padding:0 20px;\">LIVE</div><div style=\"left:216px;top:60px;width:240px;height:54px;background:#111318;color:#fff;font-size:28px;justify-content:center;padding:0 20px;\">PRETORIA</div><div style=\"left:96px;top:890px;width:700px;height:76px;background:#fff;color:#111318;font-size:46px;justify-content:flex-start;padding:0 30px;\">Sipho Nkosi</div><div style=\"left:96px;top:966px;width:700px;height:48px;background:#c8102e;color:#fff;font-size:26px;justify-content:flex-start;padding:0 30px;\">Senior Reporter</div>"
  },
  {
    "id": "o16",
    "code": "O16",
    "name": "News: split interview",
    "fullLabel": "16. News: split interview",
    "category": "News",
    "width": 1920,
    "height": 1080,
    "stageHtml": "<div style=\"left:90px;top:180px;width:850px;height:600px;background:transparent;color:#fff;font-size:30px;justify-content:flex-start;padding:0 20px;border:6px solid #fff;\"></div><div style=\"left:980px;top:180px;width:850px;height:600px;background:transparent;color:#fff;font-size:30px;justify-content:flex-start;padding:0 20px;border:6px solid #fff;\"></div><div style=\"left:90px;top:780px;width:850px;height:60px;background:#002f6c;color:#fff;font-size:30px;justify-content:flex-start;padding:0 20px;\">STUDIO</div><div style=\"left:980px;top:780px;width:850px;height:60px;background:#c8102e;color:#fff;font-size:30px;justify-content:flex-start;padding:0 20px;\">ON THE SCENE</div><div style=\"left:90px;top:880px;width:1740px;height:90px;background:#fff;color:#111318;font-size:48px;justify-content:flex-start;padding:0 30px;\">Communities respond to the new transport plan</div>"
  },
  {
    "id": "o17",
    "code": "O17",
    "name": "News: coming up",
    "fullLabel": "17. News: coming up",
    "category": "News",
    "width": 1920,
    "height": 1080,
    "stageHtml": "<div style=\"left:1180px;top:240px;width:640px;height:80px;background:#002f6c;color:#fff;font-size:42px;justify-content:flex-start;padding:0 30px;\">COMING UP</div><div style=\"left:1180px;top:320px;width:160px;height:128px;background:#c8102e;color:#fff;font-size:36px;justify-content:center;padding:0 20px;\">19:15</div><div style=\"left:1340px;top:320px;width:480px;height:128px;background:#fff;color:#111318;font-size:32px;justify-content:flex-start;padding:0 20px;\">Business update</div><div style=\"left:1180px;top:450px;width:160px;height:128px;background:#c8102e;color:#fff;font-size:36px;justify-content:center;padding:0 20px;\">19:30</div><div style=\"left:1340px;top:450px;width:480px;height:128px;background:#eceef1;color:#111318;font-size:32px;justify-content:flex-start;padding:0 20px;\">Sport</div><div style=\"left:1180px;top:580px;width:160px;height:128px;background:#c8102e;color:#fff;font-size:36px;justify-content:center;padding:0 20px;\">19:45</div><div style=\"left:1340px;top:580px;width:480px;height:128px;background:#fff;color:#111318;font-size:32px;justify-content:flex-start;padding:0 20px;\">Weather</div>"
  },
  {
    "id": "o18",
    "code": "O18",
    "name": "News: key facts",
    "fullLabel": "18. News: key facts",
    "category": "News",
    "width": 1920,
    "height": 1080,
    "stageHtml": "<div style=\"left:96px;top:260px;width:760px;height:84px;background:#c8102e;color:#fff;font-size:44px;justify-content:flex-start;padding:0 30px;\">WHAT WE KNOW</div><div style=\"left:96px;top:344px;width:760px;height:110px;background:#fff;color:#111318;font-size:34px;justify-content:flex-start;padding:0 30px;\">■&emsp;Outage began early this morning</div><div style=\"left:96px;top:456px;width:760px;height:110px;background:#eceef1;color:#111318;font-size:34px;justify-content:flex-start;padding:0 30px;\">■&emsp;Crews are on site</div><div style=\"left:96px;top:568px;width:760px;height:110px;background:#fff;color:#111318;font-size:34px;justify-content:flex-start;padding:0 30px;\">■&emsp;Officials to brief at 18:00</div>"
  },
  {
    "id": "o19",
    "code": "O19",
    "name": "Podcast: host and guest",
    "fullLabel": "19. Podcast: host and guest",
    "category": "Podcast",
    "width": 1920,
    "height": 1080,
    "stageHtml": "<div style=\"left:96px;top:880px;width:620px;height:72px;background:#fff;color:#111318;font-size:42px;justify-content:flex-start;padding:0 28px;\">Thandi Zulu</div><div style=\"left:96px;top:952px;width:620px;height:46px;background:#e8590c;color:#fff;font-size:24px;justify-content:flex-start;padding:0 28px;\">HOST</div><div style=\"left:1204px;top:880px;width:620px;height:72px;background:#fff;color:#111318;font-size:42px;justify-content:flex-start;padding:0 28px;\">Pieter Meyer</div><div style=\"left:1204px;top:952px;width:620px;height:46px;background:#e8590c;color:#fff;font-size:24px;justify-content:flex-start;padding:0 28px;\">GUEST · Entrepreneur</div>"
  },
  {
    "id": "o20",
    "code": "O20",
    "name": "Podcast: topic bar",
    "fullLabel": "20. Podcast: topic bar",
    "category": "Podcast",
    "width": 1920,
    "height": 1080,
    "stageHtml": "<div style=\"left:96px;top:930px;width:260px;height:90px;background:#e8590c;color:#fff;font-size:36px;justify-content:center;padding:0 20px;\">THE TALK</div><div style=\"left:356px;top:930px;width:1240px;height:90px;background:#111318;color:#fff;font-size:42px;justify-content:flex-start;padding:0 30px;\">Starting a business with very little money</div><div style=\"left:1596px;top:930px;width:228px;height:90px;background:#fff;color:#111318;font-size:38px;justify-content:center;padding:0 20px;\">EP 12</div>"
  },
  {
    "id": "o21",
    "code": "O21",
    "name": "Podcast: listener question",
    "fullLabel": "21. Podcast: listener question",
    "category": "Podcast",
    "width": 1920,
    "height": 1080,
    "stageHtml": "<div style=\"left:96px;top:720px;width:860px;height:56px;background:#e8590c;color:#fff;font-size:28px;justify-content:flex-start;padding:0 30px;\">LISTENER QUESTION</div><div style=\"left:96px;top:776px;width:860px;height:170px;background:#fff;color:#111318;font-size:46px;justify-content:flex-start;padding:0 30px;\">“How did you find your\nfirst customer?”</div><div style=\"left:96px;top:946px;width:860px;height:48px;background:#111318;color:#fff;font-size:26px;justify-content:flex-start;padding:0 30px;\">From Ayanda</div>"
  },
  {
    "id": "o22",
    "code": "O22",
    "name": "Church: preacher name",
    "fullLabel": "22. Church: preacher name",
    "category": "Church",
    "width": 1920,
    "height": 1080,
    "stageHtml": "<div style=\"left:96px;top:860px;width:12px;height:140px;background:#c9a227;color:#fff;font-size:30px;justify-content:flex-start;padding:0 20px;\"></div><div style=\"left:108px;top:860px;width:760px;height:86px;background:#f4efe4;color:#6b1f2a;font-size:50px;justify-content:flex-start;padding:0 34px;\">Pastor J. Maluleke</div><div style=\"left:108px;top:946px;width:760px;height:54px;background:#6b1f2a;color:#f4efe4;font-size:28px;justify-content:flex-start;padding:0 34px;\">Senior Pastor · Church name</div>"
  },
  {
    "id": "o23",
    "code": "O23",
    "name": "Church: scripture",
    "fullLabel": "23. Church: scripture",
    "category": "Church",
    "width": 1920,
    "height": 1080,
    "stageHtml": "<div style=\"left:260px;top:790px;width:1400px;height:56px;background:#6b1f2a;color:#c9a227;font-size:30px;justify-content:center;padding:0 20px;\">JOHN 3:16 (KJV)</div><div style=\"left:260px;top:846px;width:1400px;height:180px;background:#f4efe4;color:#111318;font-size:36px;justify-content:center;padding:0 20px;text-align:center;line-height:1.35;\">For God so loved the world, that he gave his only begotten Son,\nthat whosoever believeth in him should not perish,\nbut have everlasting life.</div>"
  },
  {
    "id": "o24",
    "code": "O24",
    "name": "Church: sermon title",
    "fullLabel": "24. Church: sermon title",
    "category": "Church",
    "width": 1920,
    "height": 1080,
    "stageHtml": "<div style=\"left:96px;top:720px;width:240px;height:64px;background:#c9a227;color:#111318;font-size:30px;justify-content:center;padding:0 20px;\">SERMON</div><div style=\"left:96px;top:784px;width:1100px;height:130px;background:#6b1f2a;color:#f4efe4;font-size:80px;justify-content:flex-start;padding:0 36px;\">Walking by Faith</div><div style=\"left:96px;top:914px;width:1100px;height:60px;background:#f4efe4;color:#6b1f2a;font-size:30px;justify-content:flex-start;padding:0 36px;\">Sunday Service · Pastor J. Maluleke</div>"
  },
  {
    "id": "o25",
    "code": "O25",
    "name": "Church: announcements",
    "fullLabel": "25. Church: announcements",
    "category": "Church",
    "width": 1920,
    "height": 1080,
    "stageHtml": "<div style=\"left:1180px;top:260px;width:640px;height:90px;background:#6b1f2a;color:#f4efe4;font-size:44px;justify-content:flex-start;padding:0 30px;\">ANNOUNCEMENTS</div><div style=\"left:1180px;top:350px;width:640px;height:138px;background:#f4efe4;color:#111318;font-size:32px;justify-content:flex-start;padding:0 30px;\">Youth meeting\nFriday · 18:00</div><div style=\"left:1180px;top:490px;width:640px;height:138px;background:#fff;color:#111318;font-size:32px;justify-content:flex-start;padding:0 30px;\">Prayer service\nWednesday · 17:30</div><div style=\"left:1180px;top:630px;width:640px;height:138px;background:#f4efe4;color:#111318;font-size:32px;justify-content:flex-start;padding:0 30px;\">Outreach day\nSaturday · 09:00</div>"
  }
];

export function buildBroadcastOverlayStandaloneHtml(
  overlay: BroadcastOverlayItem,
  stageHtmlOverride?: string,
  opts?: { solo?: boolean }
): string {
  const soloClass = opts?.solo ? " class=\"solo\"" : "";
  const safeTitle = overlay.fullLabel.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${safeTitle} · DRIX Broadcast</title>
<style>
@import url(https://fonts.googleapis.com/css2?family=Roboto+Condensed:wght@700&display=swap);
body{margin:0;background:#15171b;color:#fff;font-family:'Roboto Condensed',Arial Narrow,sans-serif}
h2{font-size:18px;margin:24px 16px 8px}.wrap{position:relative;overflow:hidden;aspect-ratio:16/9;margin:0 16px;background:linear-gradient(#5d6875 0 55%,#39533f 55%)}
.stage{position:absolute;width:1920px;height:1080px;transform-origin:0 0}
.stage div{position:absolute;box-sizing:border-box;display:flex;align-items:center;white-space:pre;animation:wipe .45s ease-out both}
.stage b{margin-left:16px;color:#d6ff3f}@keyframes wipe{from{clip-path:inset(0 100% 0 0)}}
body.solo{background:transparent}.solo h2,.solo section:not(:target){display:none}.solo .wrap{margin:0;background:none}
@media (prefers-reduced-motion:reduce){.stage div{animation:none}}
</style></head><body${soloClass}>
<section id="${overlay.id}"><h2>${safeTitle}</h2><div class="wrap"><div class="stage">${stageHtmlOverride ?? overlay.stageHtml}</div></div></section>
<script>
if(location.hash||location.search.includes('solo'))document.body.classList.add('solo');
function fit(){for(const w of document.querySelectorAll('.wrap'))w.firstChild.style.transform='scale('+(w.clientWidth/1920)+')'}
addEventListener('resize',fit);addEventListener('hashchange',fit);fit()
</script></body></html>`;
}
