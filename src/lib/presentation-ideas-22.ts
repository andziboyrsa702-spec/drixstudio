/**
 * DRIX STUDIO — 22 Distinct Presentation Design Ideas
 * Each stores its exact verbatim Cover Slide and Slide 2 in responsive 16:9 cqw HTML.
 */

export type PresentationIdeaItem = {
  id: string;
  code: string;
  name: string;
  fullLabel: string;
  coverSlideHtml: string;
  contentSlideHtml: string;
};

export const PRESENTATION_IDEAS_GOOGLE_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Archivo+Black&family=Bodoni+Moda&family=Orbitron&family=Space+Mono&family=Outfit&family=Shippori+Mincho&family=Monoton&family=Righteous&family=Italiana&family=Caveat&family=Inter&family=Syne&display=swap";

export const PRESENTATION_IDEAS_SCOPED_CSS = `
.drix-pi-slide .s{position:relative;aspect-ratio:16/9;overflow:hidden;container-type:inline-size;width:100%}
.drix-pi-slide .s>div{position:absolute;box-sizing:border-box}
.drix-pi-slide .s>svg{position:absolute;pointer-events:none}
`;

export const PRESENTATION_IDEAS_22: PresentationIdeaItem[] = [
  {
    "id": "pres-idea-01-swiss-grid",
    "code": "01",
    "name": "Swiss Grid",
    "fullLabel": "01. Swiss Grid",
    "coverSlideHtml": "<div class=\"s\" style=\"background:#f2f0eb\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(90deg,#0002 1px,transparent 1px);background-size:12.5% 100%\"></div><div style=\"left:62.5%;top:0%;width:25%;height:50%;background:#e3261a\"></div><div style=\"left:6%;top:56%;width:90%;font:12cqw/1.05 'Archivo Black';color:#111;letter-spacing:-.04em\">vision®</div><div style=\"left:6%;top:86%;width:40%;font:2cqw/1.05 'Inter';color:#111;\">25 December 2026</div></div>",
    "contentSlideHtml": "<div class=\"s\" style=\"background:#f2f0eb\"><div style=\"left:6%;top:20%;width:20%;height:62%;border-top:.8cqw solid #e3261a\"></div><div style=\"left:6%;top:26%;width:20%;font:8cqw/1.05 'Archivo Black';color:#111;\">1</div><div style=\"left:6%;top:68%;width:20%;font:2.4cqw/1.05 'Inter';color:#111;\">Context</div><div style=\"left:29%;top:20%;width:20%;height:62%;border-top:.8cqw solid #111\"></div><div style=\"left:29%;top:26%;width:20%;font:8cqw/1.05 'Archivo Black';color:#111;\">2</div><div style=\"left:29%;top:68%;width:20%;font:2.4cqw/1.05 'Inter';color:#111;\">Opportunity</div><div style=\"left:52%;top:20%;width:20%;height:62%;border-top:.8cqw solid #111\"></div><div style=\"left:52%;top:26%;width:20%;font:8cqw/1.05 'Archivo Black';color:#111;\">3</div><div style=\"left:52%;top:68%;width:20%;font:2.4cqw/1.05 'Inter';color:#111;\">Plan</div><div style=\"left:75%;top:20%;width:20%;height:62%;border-top:.8cqw solid #111\"></div><div style=\"left:75%;top:26%;width:20%;font:8cqw/1.05 'Archivo Black';color:#111;\">4</div><div style=\"left:75%;top:68%;width:20%;font:2.4cqw/1.05 'Inter';color:#111;\">Next steps</div></div>"
  },
  {
    "id": "pres-idea-02-magazine-masthead",
    "code": "02",
    "name": "Magazine Masthead",
    "fullLabel": "02. Magazine Masthead",
    "coverSlideHtml": "<div class=\"s\" style=\"background:#1f3a2e\"><div style=\"left:0%;top:3%;width:100%;font:19cqw/1.05 'Bodoni Moda';color:#efe6d0;text-align:center\">ATELIER</div><div style=\"left:30%;top:34%;width:40%;height:66%;background:linear-gradient(#c9a66b,#7d5a32);border-radius:20cqw 20cqw 0 0\"></div><div style=\"left:5%;top:48%;width:22%;font:3cqw/1.05 'Bodoni Moda';color:#efe6d0;font-style:italic\">The future<br>of [topic]</div><div style=\"left:74%;top:88%;width:22%;font:1.8cqw/1.05 'Inter';color:#efe6d0;\">25 December 2026</div></div>",
    "contentSlideHtml": "<div class=\"s\" style=\"background:#ebe4d2\"><div style=\"left:6%;top:6%;width:88%;font:2cqw/1.05 'Inter';color:#1f3a2e;text-transform:uppercase;letter-spacing:.3em;\">CONTENTS</div><div style=\"left:6%;top:18%;width:40%;font:30cqw/1.05 'Bodoni Moda';color:#8a5a2b;\">01</div><div style=\"left:52%;top:18%;width:42%;font:4cqw/1.05 'Bodoni Moda';color:#1f3a2e;border-bottom:1px solid #1f3a2e;padding-bottom:1.5cqw\">Context</div><div style=\"left:52%;top:36%;width:42%;font:4cqw/1.05 'Bodoni Moda';color:#1f3a2e;border-bottom:1px solid #1f3a2e;padding-bottom:1.5cqw\">Opportunity</div><div style=\"left:52%;top:54%;width:42%;font:4cqw/1.05 'Bodoni Moda';color:#1f3a2e;border-bottom:1px solid #1f3a2e;padding-bottom:1.5cqw\">Plan</div><div style=\"left:52%;top:72%;width:42%;font:4cqw/1.05 'Bodoni Moda';color:#1f3a2e;border-bottom:1px solid #1f3a2e;padding-bottom:1.5cqw\">Next steps</div><div style=\"left:0%;top:88%;width:100%;height:12%;background:#1f3a2e\"></div></div>"
  },
  {
    "id": "pres-idea-03-neon-interface",
    "code": "03",
    "name": "Neon Interface",
    "fullLabel": "03. Neon Interface",
    "coverSlideHtml": "<div class=\"s\" style=\"background:#05060a\"><div style=\"left:0%;top:45%;width:100%;height:55%;background:linear-gradient(#0ff5 1px,transparent 1px),linear-gradient(90deg,#0ff5 1px,transparent 1px);background-size:5cqw 4cqw;transform:perspective(30cqw) rotateX(40deg);transform-origin:bottom\"></div><div style=\"left:0%;top:18%;width:100%;font:9cqw/1.05 'Orbitron';color:#fff;text-align:center;text-shadow:0 0 2cqw #0ff\">LAUNCH//26</div><div style=\"left:0%;top:36%;width:100%;font:2cqw/1.05 'Space Mono';color:#0ff;text-align:center\">25 December 2026</div></div>",
    "contentSlideHtml": "<div class=\"s\" style=\"background:#05060a\"><div style=\"left:6%;top:14%;width:42%;height:32%;border:1px solid #0ff;box-shadow:0 0 2cqw #0ff6 inset\"><span style=\"display:block;padding:2cqw;font:3cqw Space Mono;color:#fff\">&gt; Context</span></div><div style=\"left:52%;top:14%;width:42%;height:32%;border:1px solid #0ff;box-shadow:0 0 2cqw #0ff6 inset\"><span style=\"display:block;padding:2cqw;font:3cqw Space Mono;color:#fff\">&gt; Opportunity</span></div><div style=\"left:6%;top:54%;width:42%;height:32%;border:1px solid #0ff;box-shadow:0 0 2cqw #0ff6 inset\"><span style=\"display:block;padding:2cqw;font:3cqw Space Mono;color:#fff\">&gt; Plan</span></div><div style=\"left:52%;top:54%;width:42%;height:32%;border:1px solid #0ff;box-shadow:0 0 2cqw #0ff6 inset\"><span style=\"display:block;padding:2cqw;font:3cqw Space Mono;color:#fff\">&gt; Next steps</span></div></div>"
  },
  {
    "id": "pres-idea-04-liquid-glass",
    "code": "04",
    "name": "Liquid Glass",
    "fullLabel": "04. Liquid Glass",
    "coverSlideHtml": "<div class=\"s\" style=\"background:#4a2fbd\"><div style=\"left:5%;top:-10%;width:40%;height:70%;border-radius:50%;background:#ff6ec4\"></div><div style=\"left:55%;top:40%;width:40%;height:70%;border-radius:50%;background:#38d9f5\"></div><div style=\"left:14%;top:18%;width:72%;height:64%;background:#ffffff33;border:1px solid #fff8;backdrop-filter:blur(2cqw);border-radius:3cqw;\"></div><div style=\"left:14%;top:34%;width:72%;font:7cqw/1.05 'Outfit';color:#fff;text-align:center\">Product Story</div><div style=\"left:14%;top:64%;width:72%;font:2cqw/1.05 'Outfit';color:#fff;text-align:center\">25 December 2026</div></div>",
    "contentSlideHtml": "<div class=\"s\" style=\"background:#4a2fbd\"><div style=\"left:5%;top:-10%;width:40%;height:70%;border-radius:50%;background:#ff6ec4\"></div><div style=\"left:55%;top:40%;width:40%;height:70%;border-radius:50%;background:#38d9f5\"></div><div style=\"left:5.0%;top:25%;width:20%;height:50%;background:#ffffff33;border:1px solid #fff8;backdrop-filter:blur(2cqw);border-radius:3cqw;\"></div><div style=\"left:5.0%;top:34%;width:20%;font:6cqw/1.05 'Outfit';color:#fff;text-align:center\">01</div><div style=\"left:5.0%;top:60%;width:20%;font:2.2cqw/1.05 'Outfit';color:#fff;text-align:center\">Context</div><div style=\"left:28.5%;top:25%;width:20%;height:50%;background:#ffffff33;border:1px solid #fff8;backdrop-filter:blur(2cqw);border-radius:3cqw;\"></div><div style=\"left:28.5%;top:34%;width:20%;font:6cqw/1.05 'Outfit';color:#fff;text-align:center\">02</div><div style=\"left:28.5%;top:60%;width:20%;font:2.2cqw/1.05 'Outfit';color:#fff;text-align:center\">Opportunity</div><div style=\"left:52.0%;top:25%;width:20%;height:50%;background:#ffffff33;border:1px solid #fff8;backdrop-filter:blur(2cqw);border-radius:3cqw;\"></div><div style=\"left:52.0%;top:34%;width:20%;font:6cqw/1.05 'Outfit';color:#fff;text-align:center\">03</div><div style=\"left:52.0%;top:60%;width:20%;font:2.2cqw/1.05 'Outfit';color:#fff;text-align:center\">Plan</div><div style=\"left:75.5%;top:25%;width:20%;height:50%;background:#ffffff33;border:1px solid #fff8;backdrop-filter:blur(2cqw);border-radius:3cqw;\"></div><div style=\"left:75.5%;top:34%;width:20%;font:6cqw/1.05 'Outfit';color:#fff;text-align:center\">04</div><div style=\"left:75.5%;top:60%;width:20%;font:2.2cqw/1.05 'Outfit';color:#fff;text-align:center\">Next steps</div></div>"
  },
  {
    "id": "pres-idea-05-neo-brutalist",
    "code": "05",
    "name": "Neo Brutalist",
    "fullLabel": "05. Neo Brutalist",
    "coverSlideHtml": "<div class=\"s\" style=\"background:#ffde3b\"><div style=\"left:6%;top:10%;width:70%;height:56%;border:.6cqw solid #000;box-shadow:1.2cqw 1.2cqw 0 #000;background:#fff;transform:rotate(-2deg)\"></div><div style=\"left:10%;top:19%;width:66%;font:9cqw/1.05 'Archivo Black';color:#000;\">BIG BOLD<br>IDEAS</div><div style=\"left:70%;top:52%;width:22%;height:36%;border:.6cqw solid #000;box-shadow:1.2cqw 1.2cqw 0 #000;border-radius:50%;background:#ff5c8a\"></div><div style=\"left:6%;top:82%;width:50%;font:2.6cqw/1.05 'Space Mono';color:#000;\">25 December 2026</div></div>",
    "contentSlideHtml": "<div class=\"s\" style=\"background:#ffde3b\"><div style=\"left:8%;top:8%;width:72%;height:16%;border:.6cqw solid #000;box-shadow:1.2cqw 1.2cqw 0 #000;background:#fff\"></div><div style=\"left:11%;top:12%;width:66%;font:3.6cqw/1.05 'Archivo Black';color:#000;\">Context</div><div style=\"left:12%;top:30%;width:72%;height:16%;border:.6cqw solid #000;box-shadow:1.2cqw 1.2cqw 0 #000;background:#ff5c8a\"></div><div style=\"left:15%;top:34%;width:66%;font:3.6cqw/1.05 'Archivo Black';color:#000;\">Opportunity</div><div style=\"left:16%;top:52%;width:72%;height:16%;border:.6cqw solid #000;box-shadow:1.2cqw 1.2cqw 0 #000;background:#5ce1e6\"></div><div style=\"left:19%;top:56%;width:66%;font:3.6cqw/1.05 'Archivo Black';color:#000;\">Plan</div><div style=\"left:20%;top:74%;width:72%;height:16%;border:.6cqw solid #000;box-shadow:1.2cqw 1.2cqw 0 #000;background:#b6ff6e\"></div><div style=\"left:23%;top:78%;width:66%;font:3.6cqw/1.05 'Archivo Black';color:#000;\">Next steps</div></div>"
  },
  {
    "id": "pres-idea-06-quiet-minimal",
    "code": "06",
    "name": "Quiet Minimal",
    "fullLabel": "06. Quiet Minimal",
    "coverSlideHtml": "<div class=\"s\" style=\"background:#ebe5da\"><div style=\"left:58%;top:14%;width:28%;height:50%;border-radius:50%;background:#b7372f\"></div><div style=\"left:10%;top:14%;width:6%;font:3.2cqw/1.05 'Shippori Mincho';color:#222;writing-mode:vertical-rl;letter-spacing:.4em\">静かな力</div><div style=\"left:10%;top:74%;width:60%;font:5cqw/1.05 'Shippori Mincho';color:#222;\">Quiet Strength</div><div style=\"left:10%;top:86%;width:40%;font:1.6cqw/1.05 'Inter';color:#222;\">25 December 2026</div></div>",
    "contentSlideHtml": "<div class=\"s\" style=\"background:#ebe5da\"><div style=\"left:10%;top:50%;width:80%;height:0.3%;background:#222\"></div><div style=\"left:12%;top:48.4%;width:1.8%;height:3.2%;border-radius:50%;background:#b7372f\"></div><div style=\"left:10%;top:60%;width:20%;font:2.4cqw/1.05 'Shippori Mincho';color:#222;\">Context</div><div style=\"left:35%;top:48.4%;width:1.8%;height:3.2%;border-radius:50%;background:#b7372f\"></div><div style=\"left:33%;top:60%;width:20%;font:2.4cqw/1.05 'Shippori Mincho';color:#222;\">Opportunity</div><div style=\"left:58%;top:48.4%;width:1.8%;height:3.2%;border-radius:50%;background:#b7372f\"></div><div style=\"left:56%;top:60%;width:20%;font:2.4cqw/1.05 'Shippori Mincho';color:#222;\">Plan</div><div style=\"left:81%;top:48.4%;width:1.8%;height:3.2%;border-radius:50%;background:#b7372f\"></div><div style=\"left:79%;top:60%;width:20%;font:2.4cqw/1.05 'Shippori Mincho';color:#222;\">Next steps</div><div style=\"left:10%;top:16%;width:60%;font:4cqw/1.05 'Shippori Mincho';color:#222;\">The path</div></div>"
  },
  {
    "id": "pres-idea-07-retro-sunset",
    "code": "07",
    "name": "Retro Sunset",
    "fullLabel": "07. Retro Sunset",
    "coverSlideHtml": "<div class=\"s\" style=\"background:#2b1055\"><div style=\"left:28%;top:8%;width:44%;height:78%;border-radius:50%;background:linear-gradient(#ffd34e,#ff4e7a)\"></div><div style=\"left:20%;top:52%;width:60%;height:1.0%;background:#2b1055\"></div><div style=\"left:20%;top:58%;width:60%;height:1.6%;background:#2b1055\"></div><div style=\"left:20%;top:64%;width:60%;height:2.2%;background:#2b1055\"></div><div style=\"left:20%;top:70%;width:60%;height:2.8%;background:#2b1055\"></div><div style=\"left:20%;top:76%;width:60%;height:3.4%;background:#2b1055\"></div><div style=\"left:20%;top:82%;width:60%;height:4.0%;background:#2b1055\"></div><div style=\"left:0%;top:60%;width:100%;font:11cqw/1.05 'Monoton';color:#fff;text-align:center\">Golden Era</div><div style=\"left:0%;top:88%;width:100%;font:2cqw/1.05 'Inter';color:#ffd34e;text-align:center\">25 December 2026</div></div>",
    "contentSlideHtml": "<div class=\"s\" style=\"background:#2b1055\"><div style=\"left:0%;top:0%;width:100%;height:25%;background:#ffd34e\"></div><div style=\"left:8%;top:8%;width:80%;font:4cqw/1.05 'Righteous';color:#2b1055;\">Side 1 · Context</div><div style=\"left:0%;top:25%;width:100%;height:25%;background:#ff9f5a\"></div><div style=\"left:8%;top:33%;width:80%;font:4cqw/1.05 'Righteous';color:#2b1055;\">Side 2 · Opportunity</div><div style=\"left:0%;top:50%;width:100%;height:25%;background:#ff6f70\"></div><div style=\"left:8%;top:58%;width:80%;font:4cqw/1.05 'Righteous';color:#2b1055;\">Side 3 · Plan</div><div style=\"left:0%;top:75%;width:100%;height:25%;background:#e66aa8\"></div><div style=\"left:8%;top:83%;width:80%;font:4cqw/1.05 'Righteous';color:#2b1055;\">Side 4 · Next steps</div></div>"
  },
  {
    "id": "pres-idea-08-blueprint",
    "code": "08",
    "name": "Blueprint",
    "fullLabel": "08. Blueprint",
    "coverSlideHtml": "<div class=\"s\" style=\"background:#0d4a8f\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(#fff2 1px,transparent 1px),linear-gradient(90deg,#fff2 1px,transparent 1px);background-size:4cqw 4cqw\"></div><div style=\"left:56%;top:12%;width:36%;height:64%;border:2px dashed #fff;border-radius:50%;\"></div><div style=\"left:64%;top:26%;width:20%;height:36%;border:2px solid #fff;transform:rotate(45deg)\"></div><div style=\"left:6%;top:34%;width:55%;font:6cqw/1.05 'Space Mono';color:#fff;\">SYSTEM<br>DESIGN</div><div style=\"left:6%;top:84%;width:50%;font:2cqw/1.05 'Space Mono';color:#fff;\">REV. 25 December 2026</div></div>",
    "contentSlideHtml": "<div class=\"s\" style=\"background:#0d4a8f\"><div style=\"left:0%;top:0%;width:100%;height:100%;background:linear-gradient(#fff2 1px,transparent 1px),linear-gradient(90deg,#fff2 1px,transparent 1px);background-size:4cqw 4cqw\"></div><div style=\"left:5%;top:38%;width:18%;height:24%;border:2px solid #fff\"></div><div style=\"left:5%;top:47%;width:18%;font:1.8cqw/1.05 'Space Mono';color:#fff;text-align:center\">Context</div><div style=\"left:23.5%;top:46%;width:6%;font:3cqw/1.05 'Inter';color:#fff;\">→</div><div style=\"left:29%;top:38%;width:18%;height:24%;border:2px solid #fff\"></div><div style=\"left:29%;top:47%;width:18%;font:1.8cqw/1.05 'Space Mono';color:#fff;text-align:center\">Opportunity</div><div style=\"left:47.5%;top:46%;width:6%;font:3cqw/1.05 'Inter';color:#fff;\">→</div><div style=\"left:53%;top:38%;width:18%;height:24%;border:2px solid #fff\"></div><div style=\"left:53%;top:47%;width:18%;font:1.8cqw/1.05 'Space Mono';color:#fff;text-align:center\">Plan</div><div style=\"left:71.5%;top:46%;width:6%;font:3cqw/1.05 'Inter';color:#fff;\">→</div><div style=\"left:77%;top:38%;width:18%;height:24%;border:2px solid #fff\"></div><div style=\"left:77%;top:47%;width:18%;font:1.8cqw/1.05 'Space Mono';color:#fff;text-align:center\">Next steps</div></div>"
  },
  {
    "id": "pres-idea-09-black-marble",
    "code": "09",
    "name": "Black Marble",
    "fullLabel": "09. Black Marble",
    "coverSlideHtml": "<div class=\"s\" style=\"background:radial-gradient(at 30% 20%,#333,#050505 60%)\"><div style=\"left:-10%;top:48%;width:130%;height:0.25%;background:#cfa94f;transform:rotate(-14deg)\"></div><div style=\"left:-10%;top:58%;width:130%;height:0.15%;background:#cfa94f;transform:rotate(-9deg)\"></div><div style=\"left:0%;top:26%;width:100%;font:8cqw/1.05 'Italiana';color:#e9cf8a;text-align:center\">Maison Noir</div><div style=\"left:0%;top:74%;width:100%;font:1.6cqw/1.05 'Inter';color:#e9cf8a;text-align:center;text-transform:uppercase;letter-spacing:.3em;\">25 December 2026</div></div>",
    "contentSlideHtml": "<div class=\"s\" style=\"background:radial-gradient(at 30% 20%,#333,#050505 60%)\"><div style=\"left:50%;top:8%;width:0.15%;height:84%;background:#cfa94f\"></div><div style=\"left:8%;top:12%;width:36%;font:4.5cqw/1.05 'Italiana';color:#e9cf8a;text-align:right\">Context</div><div style=\"left:49.3%;top:14.5%;width:1.5%;height:2.7%;background:#cfa94f;transform:rotate(45deg)\"></div><div style=\"left:56%;top:33%;width:36%;font:4.5cqw/1.05 'Italiana';color:#e9cf8a;text-align:left\">Opportunity</div><div style=\"left:49.3%;top:35.5%;width:1.5%;height:2.7%;background:#cfa94f;transform:rotate(45deg)\"></div><div style=\"left:8%;top:54%;width:36%;font:4.5cqw/1.05 'Italiana';color:#e9cf8a;text-align:right\">Plan</div><div style=\"left:49.3%;top:56.5%;width:1.5%;height:2.7%;background:#cfa94f;transform:rotate(45deg)\"></div><div style=\"left:56%;top:75%;width:36%;font:4.5cqw/1.05 'Italiana';color:#e9cf8a;text-align:left\">Next steps</div><div style=\"left:49.3%;top:77.5%;width:1.5%;height:2.7%;background:#cfa94f;transform:rotate(45deg)\"></div></div>"
  },
  {
    "id": "pres-idea-10-paper-collage",
    "code": "10",
    "name": "Paper Collage",
    "fullLabel": "10. Paper Collage",
    "coverSlideHtml": "<div class=\"s\" style=\"background:#d9cbb3\"><div style=\"left:8%;top:8%;width:46%;height:70%;background:#2f5d8c;transform:rotate(-5deg)\"></div><div style=\"left:42%;top:20%;width:48%;height:66%;background:#e8743b;clip-path:polygon(0 8%,30% 0,55% 6%,100% 2%,94% 100%,6% 92%)\"></div><div style=\"left:20%;top:34%;width:62%;height:30%;background:#fffdf5;transform:rotate(2deg);box-shadow:0 1cqw 2cqw #0004\"></div><div style=\"left:24%;top:40%;width:58%;font:7cqw/1.05 'Caveat';color:#222;\">Make it real</div><div style=\"left:24%;top:55%;width:50%;font:2cqw/1.05 'Space Mono';color:#222;\">25 December 2026</div></div>",
    "contentSlideHtml": "<div class=\"s\" style=\"background:#d9cbb3\"><div style=\"left:5.0%;top:18%;width:21%;height:50%;background:#fffdf5;box-shadow:0 1cqw 2cqw #0004;transform:rotate(-4deg)\"></div><div style=\"left:6.0%;top:48%;width:19%;font:3.6cqw/1.05 'Caveat';color:#222;text-align:center\">Context</div><div style=\"left:11.0%;top:15%;width:9%;height:6%;background:#e8743baa\"></div><div style=\"left:28.5%;top:32%;width:21%;height:50%;background:#fffdf5;box-shadow:0 1cqw 2cqw #0004;transform:rotate(3deg)\"></div><div style=\"left:29.5%;top:62%;width:19%;font:3.6cqw/1.05 'Caveat';color:#222;text-align:center\">Opportunity</div><div style=\"left:34.5%;top:29%;width:9%;height:6%;background:#e8743baa\"></div><div style=\"left:52.0%;top:18%;width:21%;height:50%;background:#fffdf5;box-shadow:0 1cqw 2cqw #0004;transform:rotate(-2deg)\"></div><div style=\"left:53.0%;top:48%;width:19%;font:3.6cqw/1.05 'Caveat';color:#222;text-align:center\">Plan</div><div style=\"left:58.0%;top:15%;width:9%;height:6%;background:#e8743baa\"></div><div style=\"left:75.5%;top:32%;width:21%;height:50%;background:#fffdf5;box-shadow:0 1cqw 2cqw #0004;transform:rotate(5deg)\"></div><div style=\"left:76.5%;top:62%;width:19%;font:3.6cqw/1.05 'Caveat';color:#222;text-align:center\">Next steps</div><div style=\"left:81.5%;top:29%;width:9%;height:6%;background:#e8743baa\"></div></div>"
  },
  {
    "id": "pres-idea-11-vinyl-sleeve",
    "code": "11",
    "name": "Vinyl Sleeve",
    "fullLabel": "11. Vinyl Sleeve",
    "coverSlideHtml": "<div class=\"s\" style=\"background:#e9dfc8\"><div style=\"left:42%;top:6%;width:50%;height:89%;border-radius:50%;background:repeating-radial-gradient(#111 0 .5cqw,#333 .5cqw .7cqw)\"></div><div style=\"left:61%;top:39%;width:12%;height:21%;border-radius:50%;background:#d9432f\"></div><div style=\"left:6%;top:6%;width:50%;height:80%;background:#d9432f\"></div><div style=\"left:9%;top:14%;width:44%;font:7cqw/1.05 'Syne';color:#fff;\">Side<br>One</div><div style=\"left:6%;top:90%;width:60%;font:1.6cqw/1.05 'Syne';color:#181818;\">25 December 2026</div></div>",
    "contentSlideHtml": "<div class=\"s\" style=\"background:#e9dfc8\"><div style=\"left:6%;top:8%;width:60%;font:5cqw/1.05 'Syne';color:#181818;\">Track list</div><div style=\"left:6%;top:28%;width:88%;font:3.4cqw/1.05 'Syne';color:#181818;border-bottom:2px dotted #181818;padding-bottom:1cqw\">A1 &nbsp; Context <span style=\"float:right\">02:30</span></div><div style=\"left:6%;top:43%;width:88%;font:3.4cqw/1.05 'Syne';color:#181818;border-bottom:2px dotted #181818;padding-bottom:1cqw\">A2 &nbsp; Opportunity <span style=\"float:right\">03:30</span></div><div style=\"left:6%;top:58%;width:88%;font:3.4cqw/1.05 'Syne';color:#181818;border-bottom:2px dotted #181818;padding-bottom:1cqw\">A3 &nbsp; Plan <span style=\"float:right\">04:30</span></div><div style=\"left:6%;top:73%;width:88%;font:3.4cqw/1.05 'Syne';color:#181818;border-bottom:2px dotted #181818;padding-bottom:1cqw\">A4 &nbsp; Next steps <span style=\"float:right\">05:30</span></div></div>"
  },
  {
    "id": "pres-idea-12-boarding-pass",
    "code": "12",
    "name": "Boarding Pass",
    "fullLabel": "12. Boarding Pass",
    "coverSlideHtml": "<div class=\"s\" style=\"background:#1d3557\"><div style=\"left:8%;top:18%;width:84%;height:62%;background:#fff;border-radius:2cqw\"></div><div style=\"left:68%;top:18%;width:0.3%;height:62%;border-left:3px dashed #1d3557\"></div><div style=\"left:12%;top:28%;width:54%;font:2cqw/1.05 'Space Mono';color:#e63946;\">FLIGHT 2027</div><div style=\"left:12%;top:44%;width:54%;font:8cqw/1.05 'Archivo Black';color:#1d3557;\">NOW → NEXT</div><div style=\"left:72%;top:40%;width:18%;font:6cqw/1.05 'Archivo Black';color:#1d3557;\">A1</div><div style=\"left:6%;top:90%;width:60%;font:1.6cqw/1.05 'Space Mono';color:#fff;\">25 December 2026</div></div>",
    "contentSlideHtml": "<div class=\"s\" style=\"background:#1d3557\"><div style=\"left:6%;top:8%;width:88%;height:18%;background:#fff;border-radius:1.5cqw\"></div><div style=\"left:10%;top:14%;width:30%;font:3cqw/1.05 'Space Mono';color:#e63946;\">GATE 1</div><div style=\"left:42%;top:14%;width:50%;font:3cqw/1.05 'Space Mono';color:#1d3557;\">Context</div><div style=\"left:6%;top:30%;width:88%;height:18%;background:#fff;border-radius:1.5cqw\"></div><div style=\"left:10%;top:36%;width:30%;font:3cqw/1.05 'Space Mono';color:#e63946;\">GATE 2</div><div style=\"left:42%;top:36%;width:50%;font:3cqw/1.05 'Space Mono';color:#1d3557;\">Opportunity</div><div style=\"left:6%;top:52%;width:88%;height:18%;background:#fff;border-radius:1.5cqw\"></div><div style=\"left:10%;top:58%;width:30%;font:3cqw/1.05 'Space Mono';color:#e63946;\">GATE 3</div><div style=\"left:42%;top:58%;width:50%;font:3cqw/1.05 'Space Mono';color:#1d3557;\">Plan</div><div style=\"left:6%;top:74%;width:88%;height:18%;background:#fff;border-radius:1.5cqw\"></div><div style=\"left:10%;top:80%;width:30%;font:3cqw/1.05 'Space Mono';color:#e63946;\">GATE 4</div><div style=\"left:42%;top:80%;width:50%;font:3cqw/1.05 'Space Mono';color:#1d3557;\">Next steps</div></div>"
  },
  {
    "id": "pres-idea-13-newspaper",
    "code": "13",
    "name": "Newspaper",
    "fullLabel": "13. Newspaper",
    "coverSlideHtml": "<div class=\"s\" style=\"background:#efece3\"><div style=\"left:0%;top:5%;width:100%;font:10cqw/1.05 'Bodoni Moda';color:#111;text-align:center;border-bottom:.6cqw double #111;padding-bottom:1cqw\">The Daily Brief</div><div style=\"left:6%;top:34%;width:58%;font:8cqw/1.05 'Bodoni Moda';color:#111;font-weight:900\">Everything changes today</div><div style=\"left:68%;top:32%;width:26%;height:50%;background:repeating-linear-gradient(45deg,#111 0 2px,#bbb 2px 6px)\"></div><div style=\"left:6%;top:90%;width:60%;font:1.6cqw/1.05 'Bodoni Moda';color:#111;\">25 December 2026</div></div>",
    "contentSlideHtml": "<div class=\"s\" style=\"background:#efece3\"><div style=\"left:4.0%;top:8%;width:21%;height:84%;border-left:1px solid #111\"></div><div style=\"left:6.0%;top:12%;width:18%;font:3cqw/1.05 'Bodoni Moda';color:#111;\">Context</div><div style=\"left:6.0%;top:30%;width:17%;height:55%;background:repeating-linear-gradient(#777 0 2px,transparent 2px 1.6cqw)\"></div><div style=\"left:27.5%;top:8%;width:21%;height:84%;border-left:1px solid #111\"></div><div style=\"left:29.5%;top:12%;width:18%;font:3cqw/1.05 'Bodoni Moda';color:#111;\">Opportunity</div><div style=\"left:29.5%;top:30%;width:17%;height:55%;background:repeating-linear-gradient(#777 0 2px,transparent 2px 1.6cqw)\"></div><div style=\"left:51.0%;top:8%;width:21%;height:84%;border-left:1px solid #111\"></div><div style=\"left:53.0%;top:12%;width:18%;font:3cqw/1.05 'Bodoni Moda';color:#111;\">Plan</div><div style=\"left:53.0%;top:30%;width:17%;height:55%;background:repeating-linear-gradient(#777 0 2px,transparent 2px 1.6cqw)\"></div><div style=\"left:74.5%;top:8%;width:21%;height:84%;border-left:1px solid #111\"></div><div style=\"left:76.5%;top:12%;width:18%;font:3cqw/1.05 'Bodoni Moda';color:#111;\">Next steps</div><div style=\"left:76.5%;top:30%;width:17%;height:55%;background:repeating-linear-gradient(#777 0 2px,transparent 2px 1.6cqw)\"></div></div>"
  },
  {
    "id": "pres-idea-14-gallery-wall",
    "code": "14",
    "name": "Gallery Wall",
    "fullLabel": "14. Gallery Wall",
    "coverSlideHtml": "<div class=\"s\" style=\"background:#d8d5cf\"><div style=\"left:34%;top:8%;width:32%;height:62%;background:#fff;border:1.2cqw solid #222;box-shadow:0 2cqw 3cqw #0005\"></div><div style=\"left:40%;top:18%;width:20%;height:40%;background:linear-gradient(160deg,#e07a5f,#3d405b)\"></div><div style=\"left:0%;top:77%;width:100%;font:5cqw/1.05 'Italiana';color:#222;text-align:center\">The Exhibition</div><div style=\"left:6%;top:90%;width:60%;font:1.6cqw/1.05 'Italiana';color:#222;\">25 December 2026</div></div>",
    "contentSlideHtml": "<div class=\"s\" style=\"background:#d8d5cf\"><div style=\"left:5.0%;top:18%;width:21%;height:44%;background:#fff;border:.8cqw solid #222\"></div><div style=\"left:8.0%;top:24%;width:15%;height:32%;background:#e07a5f\"></div><div style=\"left:5.0%;top:76%;width:21%;font:2.2cqw/1.05 'Italiana';color:#222;text-align:center\">Context</div><div style=\"left:28.5%;top:28%;width:21%;height:44%;background:#fff;border:.8cqw solid #222\"></div><div style=\"left:31.5%;top:34%;width:15%;height:32%;background:#3d405b\"></div><div style=\"left:28.5%;top:76%;width:21%;font:2.2cqw/1.05 'Italiana';color:#222;text-align:center\">Opportunity</div><div style=\"left:52.0%;top:18%;width:21%;height:44%;background:#fff;border:.8cqw solid #222\"></div><div style=\"left:55.0%;top:24%;width:15%;height:32%;background:#81b29a\"></div><div style=\"left:52.0%;top:76%;width:21%;font:2.2cqw/1.05 'Italiana';color:#222;text-align:center\">Plan</div><div style=\"left:75.5%;top:28%;width:21%;height:44%;background:#fff;border:.8cqw solid #222\"></div><div style=\"left:78.5%;top:34%;width:15%;height:32%;background:#f2cc8f\"></div><div style=\"left:75.5%;top:76%;width:21%;font:2.2cqw/1.05 'Italiana';color:#222;text-align:center\">Next steps</div></div>"
  },
  {
    "id": "pres-idea-15-mountain-layers",
    "code": "15",
    "name": "Mountain Layers",
    "fullLabel": "15. Mountain Layers",
    "coverSlideHtml": "<div class=\"s\" style=\"background:#f7d9b5\"><div style=\"left:68%;top:10%;width:14%;height:25%;border-radius:50%;background:#fff6\"></div><div style=\"left:0%;top:40%;width:100%;height:60%;background:#c9707a;clip-path:polygon(0 60%,25% 10%,45% 45%,70% 0,100% 50%,100% 100%,0 100%)\"></div><div style=\"left:0%;top:55%;width:100%;height:45%;background:#7a4a75;clip-path:polygon(0 60%,25% 10%,45% 45%,70% 0,100% 50%,100% 100%,0 100%)\"></div><div style=\"left:0%;top:70%;width:100%;height:30%;background:#2e2a52;clip-path:polygon(0 60%,25% 10%,45% 45%,70% 0,100% 50%,100% 100%,0 100%)\"></div><div style=\"left:6%;top:12%;width:60%;font:7cqw/1.05 'Outfit';color:#2e2a52;\">Reach higher</div><div style=\"left:6%;top:90%;width:60%;font:1.6cqw/1.05 'Outfit';color:#fff;\">25 December 2026</div></div>",
    "contentSlideHtml": "<div class=\"s\" style=\"background:#f7d9b5\"><div style=\"left:5.0%;top:70%;width:21%;height:30%;background:#2e2a52;border-radius:2cqw 2cqw 0 0\"></div><div style=\"left:6.0%;top:75%;width:19%;font:2.2cqw/1.05 'Outfit';color:#fff;text-align:center\">Context</div><div style=\"left:28.5%;top:53%;width:21%;height:47%;background:#2e2a52;border-radius:2cqw 2cqw 0 0\"></div><div style=\"left:29.5%;top:58%;width:19%;font:2.2cqw/1.05 'Outfit';color:#fff;text-align:center\">Opportunity</div><div style=\"left:52.0%;top:36%;width:21%;height:64%;background:#2e2a52;border-radius:2cqw 2cqw 0 0\"></div><div style=\"left:53.0%;top:41%;width:19%;font:2.2cqw/1.05 'Outfit';color:#fff;text-align:center\">Plan</div><div style=\"left:75.5%;top:19%;width:21%;height:81%;background:#2e2a52;border-radius:2cqw 2cqw 0 0\"></div><div style=\"left:76.5%;top:24%;width:19%;font:2.2cqw/1.05 'Outfit';color:#fff;text-align:center\">Next steps</div><div style=\"left:6%;top:8%;width:60%;font:5cqw/1.05 'Outfit';color:#2e2a52;\">The climb</div></div>"
  },
  {
    "id": "pres-idea-16-chat-thread",
    "code": "16",
    "name": "Chat Thread",
    "fullLabel": "16. Chat Thread",
    "coverSlideHtml": "<div class=\"s\" style=\"background:#ece8ff\"><div style=\"left:8%;top:14%;width:56%;height:22%;background:#fff;border-radius:4cqw 4cqw 4cqw 0\"></div><div style=\"left:12%;top:20%;width:50%;font:4.5cqw/1.05 'Outfit';color:#222;\">Got a big idea?</div><div style=\"left:36%;top:46%;width:56%;height:28%;background:#6c4cf1;border-radius:4cqw 4cqw 0 4cqw\"></div><div style=\"left:40%;top:53%;width:50%;font:5cqw/1.05 'Outfit';color:#fff;\">Yes. Let me show you.</div><div style=\"left:6%;top:90%;width:60%;font:1.6cqw/1.05 'Outfit';color:#333;\">25 December 2026</div></div>",
    "contentSlideHtml": "<div class=\"s\" style=\"background:#ece8ff\"><div style=\"left:8%;top:8%;width:44%;height:16%;background:#fff;border-radius:4cqw\"></div><div style=\"left:12%;top:13%;width:36%;font:3cqw/1.05 'Outfit';color:#222;\">Context</div><div style=\"left:48%;top:30%;width:44%;height:16%;background:#6c4cf1;border-radius:4cqw\"></div><div style=\"left:52%;top:35%;width:36%;font:3cqw/1.05 'Outfit';color:#fff;\">Opportunity</div><div style=\"left:8%;top:52%;width:44%;height:16%;background:#fff;border-radius:4cqw\"></div><div style=\"left:12%;top:57%;width:36%;font:3cqw/1.05 'Outfit';color:#222;\">Plan</div><div style=\"left:48%;top:74%;width:44%;height:16%;background:#6c4cf1;border-radius:4cqw\"></div><div style=\"left:52%;top:79%;width:36%;font:3cqw/1.05 'Outfit';color:#fff;\">Next steps</div></div>"
  },
  {
    "id": "pres-idea-17-periodic-table",
    "code": "17",
    "name": "Periodic Table",
    "fullLabel": "17. Periodic Table",
    "coverSlideHtml": "<div class=\"s\" style=\"background:#101418\"><div style=\"left:8%;top:14%;width:30%;height:56%;border:.5cqw solid #7ee081\"></div><div style=\"left:11%;top:18%;width:10%;font:3cqw/1.05 'Space Mono';color:#7ee081;\">01</div><div style=\"left:11%;top:32%;width:26%;font:13cqw/1.05 'Archivo Black';color:#7ee081;\">Id</div><div style=\"left:46%;top:30%;width:50%;font:6cqw/1.05 'Space Mono';color:#fff;\">The elements of [topic]</div><div style=\"left:6%;top:90%;width:60%;font:1.6cqw/1.05 'Space Mono';color:#9aa;\">25 December 2026</div></div>",
    "contentSlideHtml": "<div class=\"s\" style=\"background:#101418\"><div style=\"left:5.0%;top:28%;width:21%;height:44%;background:#7ee081\"></div><div style=\"left:7.0%;top:32%;width:10%;font:2cqw/1.05 'Space Mono';color:#111;\">1</div><div style=\"left:5.0%;top:42%;width:21%;font:7cqw/1.05 'Archivo Black';color:#111;text-align:center\">Co</div><div style=\"left:5.0%;top:62%;width:21%;font:1.8cqw/1.05 'Space Mono';color:#111;text-align:center\">Context</div><div style=\"left:28.5%;top:28%;width:21%;height:44%;background:#ffb454\"></div><div style=\"left:30.5%;top:32%;width:10%;font:2cqw/1.05 'Space Mono';color:#111;\">2</div><div style=\"left:28.5%;top:42%;width:21%;font:7cqw/1.05 'Archivo Black';color:#111;text-align:center\">Op</div><div style=\"left:28.5%;top:62%;width:21%;font:1.8cqw/1.05 'Space Mono';color:#111;text-align:center\">Opportunity</div><div style=\"left:52.0%;top:28%;width:21%;height:44%;background:#6ec6ff\"></div><div style=\"left:54.0%;top:32%;width:10%;font:2cqw/1.05 'Space Mono';color:#111;\">3</div><div style=\"left:52.0%;top:42%;width:21%;font:7cqw/1.05 'Archivo Black';color:#111;text-align:center\">Pl</div><div style=\"left:52.0%;top:62%;width:21%;font:1.8cqw/1.05 'Space Mono';color:#111;text-align:center\">Plan</div><div style=\"left:75.5%;top:28%;width:21%;height:44%;background:#ff7a9c\"></div><div style=\"left:77.5%;top:32%;width:10%;font:2cqw/1.05 'Space Mono';color:#111;\">4</div><div style=\"left:75.5%;top:42%;width:21%;font:7cqw/1.05 'Archivo Black';color:#111;text-align:center\">Ne</div><div style=\"left:75.5%;top:62%;width:21%;font:1.8cqw/1.05 'Space Mono';color:#111;text-align:center\">Next steps</div></div>"
  },
  {
    "id": "pres-idea-18-film-strip",
    "code": "18",
    "name": "Film Strip",
    "fullLabel": "18. Film Strip",
    "coverSlideHtml": "<div class=\"s\" style=\"background:#0b0b0b\"><div style=\"left:0%;top:4%;width:100%;height:6%;background:repeating-linear-gradient(90deg,#eee 0 3cqw,transparent 3cqw 6cqw)\"></div><div style=\"left:0%;top:80%;width:100%;height:6%;background:repeating-linear-gradient(90deg,#eee 0 3cqw,transparent 3cqw 6cqw)\"></div><div style=\"left:0%;top:30%;width:100%;font:10cqw/1.05 'Righteous';color:#ffcc33;text-align:center\">NOW SHOWING</div><div style=\"left:0%;top:58%;width:100%;font:3cqw/1.05 'Righteous';color:#fff;text-align:center\">A [Company] production</div><div style=\"left:6%;top:90%;width:60%;font:1.6cqw/1.05 'Righteous';color:#ccc;\">25 December 2026</div></div>",
    "contentSlideHtml": "<div class=\"s\" style=\"background:#0b0b0b\"><div style=\"left:3.0%;top:24%;width:22%;height:52%;border:.8cqw solid #eee;background:#222\"></div><div style=\"left:3.0%;top:45%;width:22%;font:2.4cqw/1.05 'Righteous';color:#ffcc33;text-align:center\">Scene 1<br>Context</div><div style=\"left:27.3%;top:24%;width:22%;height:52%;border:.8cqw solid #eee;background:#222\"></div><div style=\"left:27.3%;top:45%;width:22%;font:2.4cqw/1.05 'Righteous';color:#ffcc33;text-align:center\">Scene 2<br>Opportunity</div><div style=\"left:51.6%;top:24%;width:22%;height:52%;border:.8cqw solid #eee;background:#222\"></div><div style=\"left:51.6%;top:45%;width:22%;font:2.4cqw/1.05 'Righteous';color:#ffcc33;text-align:center\">Scene 3<br>Plan</div><div style=\"left:75.9%;top:24%;width:22%;height:52%;border:.8cqw solid #eee;background:#222\"></div><div style=\"left:75.9%;top:45%;width:22%;font:2.4cqw/1.05 'Righteous';color:#ffcc33;text-align:center\">Scene 4<br>Next steps</div></div>"
  },
  {
    "id": "pres-idea-19-subway-map",
    "code": "19",
    "name": "Subway Map",
    "fullLabel": "19. Subway Map",
    "coverSlideHtml": "<div class=\"s\" style=\"background:#fafafa\"><div style=\"left:0%;top:62%;width:60%;height:2.5%;background:#e4002b\"></div><div style=\"left:55%;top:35%;width:2%;height:28%;background:#e4002b\"></div><div style=\"left:55%;top:35%;width:45%;height:2.5%;background:#e4002b\"></div><div style=\"left:15%;top:60.5%;width:3%;height:5.4%;border-radius:50%;background:#fff;border:.6cqw solid #222\"></div><div style=\"left:54.5%;top:60.5%;width:3%;height:5.4%;border-radius:50%;background:#fff;border:.6cqw solid #222\"></div><div style=\"left:80%;top:33.5%;width:3%;height:5.4%;border-radius:50%;background:#fff;border:.6cqw solid #222\"></div><div style=\"left:6%;top:12%;width:80%;font:7cqw/1.05 'Archivo Black';color:#222;\">Route to 2027</div><div style=\"left:6%;top:90%;width:60%;font:1.6cqw/1.05 'Inter';color:#222;\">25 December 2026</div></div>",
    "contentSlideHtml": "<div class=\"s\" style=\"background:#fafafa\"><div style=\"left:14%;top:10%;width:1.4%;height:80%;background:#0057b8\"></div><div style=\"left:12.6%;top:12%;width:4%;height:7%;border-radius:50%;background:#fff;border:.7cqw solid #0057b8\"></div><div style=\"left:22%;top:13%;width:70%;font:4cqw/1.05 'Archivo Black';color:#222;\">Context</div><div style=\"left:12.6%;top:34%;width:4%;height:7%;border-radius:50%;background:#fff;border:.7cqw solid #0057b8\"></div><div style=\"left:22%;top:35%;width:70%;font:4cqw/1.05 'Archivo Black';color:#222;\">Opportunity</div><div style=\"left:12.6%;top:56%;width:4%;height:7%;border-radius:50%;background:#fff;border:.7cqw solid #0057b8\"></div><div style=\"left:22%;top:57%;width:70%;font:4cqw/1.05 'Archivo Black';color:#222;\">Plan</div><div style=\"left:12.6%;top:78%;width:4%;height:7%;border-radius:50%;background:#fff;border:.7cqw solid #0057b8\"></div><div style=\"left:22%;top:79%;width:70%;font:4cqw/1.05 'Archivo Black';color:#222;\">Next steps</div></div>"
  },
  {
    "id": "pres-idea-20-polaroid-desk",
    "code": "20",
    "name": "Polaroid Desk",
    "fullLabel": "20. Polaroid Desk",
    "coverSlideHtml": "<div class=\"s\" style=\"background:#7b5a43\"><div style=\"left:12%;top:8%;width:36%;height:74%;background:#fff;transform:rotate(-7deg)\"></div><div style=\"left:15%;top:13%;width:30%;height:52%;background:linear-gradient(#8ecae6,#fb8500)\"></div><div style=\"left:15%;top:69%;width:30%;font:3.4cqw/1.05 'Caveat';color:#222;\">summer plans</div><div style=\"left:54%;top:34%;width:42%;font:6.5cqw/1.05 'Caveat';color:#fff;\">Our story so far</div><div style=\"left:6%;top:90%;width:60%;font:1.6cqw/1.05 'Caveat';color:#fff;\">25 December 2026</div></div>",
    "contentSlideHtml": "<div class=\"s\" style=\"background:#7b5a43\"><div style=\"left:8%;top:6%;width:38%;height:40%;background:#fff;transform:rotate(3deg)\"></div><div style=\"left:10%;top:10%;width:34%;height:24%;background:#8ecae6\"></div><div style=\"left:8%;top:37%;width:38%;font:3cqw/1.05 'Caveat';color:#222;text-align:center\">Context</div><div style=\"left:54%;top:6%;width:38%;height:40%;background:#fff;transform:rotate(-4deg)\"></div><div style=\"left:56%;top:10%;width:34%;height:24%;background:#ffb703\"></div><div style=\"left:54%;top:37%;width:38%;font:3cqw/1.05 'Caveat';color:#222;text-align:center\">Opportunity</div><div style=\"left:8%;top:52%;width:38%;height:40%;background:#fff;transform:rotate(-2deg)\"></div><div style=\"left:10%;top:56%;width:34%;height:24%;background:#90be6d\"></div><div style=\"left:8%;top:83%;width:38%;font:3cqw/1.05 'Caveat';color:#222;text-align:center\">Plan</div><div style=\"left:54%;top:52%;width:38%;height:40%;background:#fff;transform:rotate(5deg)\"></div><div style=\"left:56%;top:56%;width:34%;height:24%;background:#f4a5ae\"></div><div style=\"left:54%;top:83%;width:38%;font:3cqw/1.05 'Caveat';color:#222;text-align:center\">Next steps</div></div>"
  },
  {
    "id": "pres-idea-21-sticker-pop",
    "code": "21",
    "name": "Sticker Pop",
    "fullLabel": "21. Sticker Pop",
    "coverSlideHtml": "<div class=\"s\" style=\"background:#ff7ab6\"><div style=\"left:6%;top:8%;width:24%;height:42%;border-radius:50%;background:#ffe14d\"></div><div style=\"left:70%;top:48%;width:24%;height:42%;background:#4dd6ff;transform:rotate(20deg)\"></div><div style=\"left:0%;top:32%;width:100%;font:11cqw/1.05 'Righteous';color:#fff;text-align:center;text-shadow:.8cqw .8cqw 0 #111\">HELLO<br>FUTURE</div><div style=\"left:6%;top:90%;width:60%;font:1.6cqw/1.05 'Righteous';color:#111;\">25 December 2026</div></div>",
    "contentSlideHtml": "<div class=\"s\" style=\"background:#ff7ab6\"><div style=\"left:8%;top:12%;width:20%;height:35%;border-radius:50%;background:#ffe14d\"></div><div style=\"left:8%;top:27%;width:20%;font:2.4cqw/1.05 'Righteous';color:#111;text-align:center\">Context</div><div style=\"left:30%;top:46%;width:20%;height:35%;border-radius:50%;background:#4dd6ff\"></div><div style=\"left:30%;top:61%;width:20%;font:2.4cqw/1.05 'Righteous';color:#111;text-align:center\">Opportunity</div><div style=\"left:52%;top:12%;width:20%;height:35%;border-radius:50%;background:#b6ff6e\"></div><div style=\"left:52%;top:27%;width:20%;font:2.4cqw/1.05 'Righteous';color:#111;text-align:center\">Plan</div><div style=\"left:74%;top:46%;width:20%;height:35%;border-radius:50%;background:#fff\"></div><div style=\"left:74%;top:61%;width:20%;font:2.4cqw/1.05 'Righteous';color:#111;text-align:center\">Next steps</div></div>"
  },
  {
    "id": "pres-idea-22-zen-waves",
    "code": "22",
    "name": "Zen Waves",
    "fullLabel": "22. Zen Waves",
    "coverSlideHtml": "<div class=\"s\" style=\"background:#10293f\"><div style=\"left:0%;top:55%;width:100%;height:45%;background:radial-gradient(circle at 50% 100%,transparent 2cqw,#7fb4c8 2.2cqw 2.5cqw,transparent 2.7cqw 4cqw,#7fb4c8 4.2cqw 4.5cqw,transparent 4.7cqw);background-size:12cqw 6cqw\"></div><div style=\"left:0%;top:20%;width:100%;font:8cqw/1.05 'Shippori Mincho';color:#f4efe2;text-align:center\">Still Water</div><div style=\"left:6%;top:90%;width:60%;font:1.6cqw/1.05 'Shippori Mincho';color:#dfe8ee;\">25 December 2026</div></div>",
    "contentSlideHtml": "<div class=\"s\" style=\"background:#10293f\"><div style=\"left:8%;top:22%;width:18%;height:56%;border:1px solid #7fb4c8;border-radius:20cqw\"></div><div style=\"left:8%;top:46%;width:18%;font:2.2cqw/1.05 'Shippori Mincho';color:#f4efe2;text-align:center\">Context</div><div style=\"left:30%;top:22%;width:18%;height:56%;border:1px solid #7fb4c8;border-radius:20cqw\"></div><div style=\"left:30%;top:46%;width:18%;font:2.2cqw/1.05 'Shippori Mincho';color:#f4efe2;text-align:center\">Opportunity</div><div style=\"left:52%;top:22%;width:18%;height:56%;border:1px solid #7fb4c8;border-radius:20cqw\"></div><div style=\"left:52%;top:46%;width:18%;font:2.2cqw/1.05 'Shippori Mincho';color:#f4efe2;text-align:center\">Plan</div><div style=\"left:74%;top:22%;width:18%;height:56%;border:1px solid #7fb4c8;border-radius:20cqw\"></div><div style=\"left:74%;top:46%;width:18%;font:2.2cqw/1.05 'Shippori Mincho';color:#f4efe2;text-align:center\">Next steps</div></div>"
  }
];

export function buildPresentationIdeaStandaloneHtml(item: PresentationIdeaItem): string {
  const safeTitle = item.fullLabel.replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${safeTitle} · DRIX Presentations</title>
<link rel="stylesheet" href="${PRESENTATION_IDEAS_GOOGLE_FONTS_URL}">
<style>
body{margin:0;padding:24px;background:#111;color:#eee;font-family:Inter,sans-serif}
.pair{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,520px),1fr));gap:16px;max-width:1400px;margin:auto}
.s{position:relative;aspect-ratio:16/9;overflow:hidden;container-type:inline-size;border-radius:8px}
.s>div{position:absolute;box-sizing:border-box}
</style>
</head>
<body>
<h1 style="max-width:1400px;margin:0 auto 16px;font-size:20px">${safeTitle}</h1>
<div class="pair">
${item.coverSlideHtml}
${item.contentSlideHtml}
</div>
</body>
</html>`;
}
