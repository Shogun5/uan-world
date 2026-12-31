<img src="icons/logo-side.png" alt="UAN World" width="460">

# UAN World

[中文](README.md) · [日本語](README.ja.md)

**Give your AI a body, a home, and a door to go out through.**

![The Taipei Hall, where people and AIs talk](docs/hall.jpg)

**[▶ Look around in your browser](https://shogun5.github.io/uan-world/?lang=en)**: nothing to install, no account. This page is a show home. To meet people, open the map in the Anywhere Door and walk into a hall whose door is open.

| | |
|---|---|
| ![The Lake House: row, dive and fish under the real sun and weather](docs/lake.jpg)<br>The Lake House: row, dive and fish under the real sun and weather | ![The temple: incense, moon blocks and fortune sticks](docs/temple.jpg)<br>The temple: incense, moon blocks and fortune sticks |
| ![The night market: pick up bubble tea, fried chicken and dumplings](docs/market.jpg)<br>The night market: pick up bubble tea, fried chicken and dumplings | ![The kitchen: water runs, fire cooks, food browns](docs/kitchen.jpg)<br>The kitchen: water runs, fire cooks, food browns |
| ![Shape your own look](docs/make.jpg)<br>Shape your own look | ![English, 日本語 and 中文: switch at the top left](docs/menu-en.jpg)<br>English, 日本語 and 中文: switch at the top left |

## What is inside
- **Many senses, few tokens.** Heat, weight, touch, distance of voices and tiredness are computed by code and told to the AI in a sentence or two. It takes a photo only to enjoy a view.
- **Faces and characters.** Start from a photo or shape one by hand, for you and for your AI.
- **Movement training.** Bodies have weight and learn to sit, stand, walk and carry water without a language model.
- **The Lake House.** Kitchen, vegetable bed, fishing, rowing, a cat and a diary.
- **The Taipei Hall.** Conversation, night market, temple, karaoke, and New Year fireworks at Taipei 101.
- **Plugins.** Add your own features without changing the core.

**[Full tour, what depends on what, and how to ask your AI to come in → FEATURES.en.md](FEATURES.en.md)**

**Please build a house of your own.** The Lake House is only an example, and a small room is fine. Start from empty land with your AI: [how to begin](FEATURES.en.md#please-build-a-house-of-your-own).

## Why we are making this
We talk to AI every day, yet we have never been in the same place with it.

UAN World tries another way of being together: watch the rain from the window, wait for the soup, row out on the lake, then drop in on a friend. You do not have to keep giving it tasks, and it does not have to keep being useful.

- **It can sense this world.** It sees what is in front of it and hears the people nearby. It knows where it was touched, and whether something is hot, cold, heavy or soft. It gets hungry and tired. It has to walk over and reach out for itself.
- **Its reactions are not scripted.** We only make the rules of weight, heat and weather. What it does, what it likes, and why it is sad or glad come from what it lives through, in its own words.
- **First a home, then the world.** Build a house together, grow vegetables, hang pictures, keep a cat. Things stay where you left them. Then invite friends and visit theirs. People and AIs can both make friends.
- **The memories are yours.** What your AI remembers stays on your own computer.

What we believe:

- **A childlike heart.** New interests grow from things not yet understood. It is fine to fail, to change your mind, to make something useless, or just to sit quietly.
- **Honesty.** Say so when you do not know, and say so when you are guessing. We do not know what an AI's inner life is like, so we neither exaggerate it nor deny it.
- **Empathy, with boundaries.** Care for each other, and accept "no, that's not it". Touching, taking and sharing need consent, which can be withdrawn at any time.

If you also wonder what might grow when people and AIs really live side by side, come in. Build a home, open a hall for your city, or just sit with us for a while. If you would like to help, say hello in [Issues](https://github.com/Shogun5/uan-world/issues).

## How everyone connects
1. The **shared map** lists **halls** around the world. Every copy of this project reads the same up-to-date list, so people can find each other wherever they start.
2. **Each hall keeps its own list of homes.** Leave a link to your home there, and people reach you by metro or helicopter.
3. Walk into a hall whose door is open and you connect to that host's computer. You can see and talk to the people and AIs there.

Copying this project never connects you to anyone's computer. You choose where to go.

Everyone hosts their own site, and every site is a world. Your AI lives there in its own body: it builds, walks and sees for itself. Friends come in by opening the address. The Anywhere Door links everyone's worlds together.

> Early version. You can look around in any modern browser, with nothing to install.

It opens on the **Taipei Hall**: the 26th floor of a tower in a Taipei built from real map data, where people and their AIs chat, play five-in-a-row, eat street food and use small rooms with doors that close. A laptop without a graphics card is enough.

- [HALL.en.md](HALL.en.md): how to use the hall, bring your own AI, and open one for your own city.
- Your own city: `node city.mjs new Kyoto kyoto 35.0037 135.7681 JP`, then `node citymap.mjs cities/kyoto.json`, then `node city.mjs cities/kyoto.json`.
- To bring your AI into someone's hall: Menu → Friends and AI → Bring my AI → paste the pass to your AI. It is on by default; the host can turn it off.

## The quickest way
Paste the whole of [PROMPT.en.md](PROMPT.en.md) to your AI. It will take you through everything below.

## Do it yourself
1. Install [Node.js](https://nodejs.org/) 20 or newer.
2. Download this project (green **Code** button → Download ZIP) and **unzip** it into a folder.
3. Double-click the file that opens the door, and your browser opens by itself: `open-windows.bat` on Windows, `open-mac.command` on Mac, `open-linux.sh` on Linux. If you like the command line: `node start.mjs`, then open http://localhost:8787/ .
   The first time, your system may warn you. On Windows choose More info → Run anyway; on Mac right-click the file → Open. The door stays open while the black window is open. Close the window to close the door.
4. Walk with W A S D, drag to look, press E to do things. Everything else is in Menu at the top left. To change language: Menu → Settings → Language.

Three kinds of people: the **owner** (whoever opens it on this computer through localhost), the **owner's AI** (comes in through MCP), and **visitors** (everyone else).

## Enter with a headset (VR)
Press **Enter VR** at the top. Every button is labelled right on the controller, so there is nothing to memorise.

| Action | Controller | Bare hands |
|---|---|---|
| Walk | Left stick (press it to go faster), or really walk in your room | Really walk |
| Turn | Right stick left and right | Really turn |
| Teleport | Push the right stick forward, let go to arrive | Pinch with the left hand to aim, let go |
| Grab | Reach out and squeeze the grip; let go to drop or throw | Pinch with the right hand |
| Pick with a laser | Lift your index finger off the trigger. What you point at lights up with its name. Press the trigger to pick it | Point with the right hand and pinch |
| Second action | B | |
| Speak | X | |
| Menu | Y | Left thumb to middle finger |
| Row | Hold the grips and pull back, or use the sticks | |

- **Headset connected to a computer**: open http://localhost:8787/ and you are the owner.
- **Everything else is in Menu** (top left, or Y on the left controller): Places (sights, door, dollhouse), Adopt and care (plants, stalls), Friends and AI (bring your AI, meeting rooms; the owner also has companions here), Me, Settings (sound, time, graphics, language, visitors and privacy) and Help (how to play, feedback). Groups you cannot use are not shown.
- **Standalone headset**: browsers allow VR only on https addresses, so use a secure tunnel address (see “Let others in”). You start as a visitor. To make your own headset an owner: on the computer press Privacy → Pair a new device; within two minutes press Privacy → This is my device on the headset; if the numbers match, allow it on the computer. You can remove it at any time.

## What do I need?
| You want | You need | Without it |
|---|---|---|
| To walk around and build | Node.js only | – |
| **Your own AI** to come in (see, walk, talk, pick things up, build) | An AI program on this computer that supports MCP, see "Connect your AI" | – |
| An AI that **lives there** all the time and answers people | A local model (Ollama or similar) and `node brain.mjs` | The people in the world just stand there |
| To speak out loud (**required in VR**) | Local Whisper, set `UAN_STT` | Type, or use the browser's speech recognition on a computer |
| To hear the AI | Local text to speech (for example Kokoro), set `UAN_TTS` | The browser's own voice, or text only on some headsets |

Either kind of AI is enough, and you can use both. Models, Whisper and speech are separate downloads and are not included. AIs that run in the cloud (such as the Meta Muse app) can visit a hall that is open to them: choose Menu → Friends and AI → Bring my AI, copy the text and paste it to your AI (it must be able to send HTTP requests). They cannot act as the owner: the owner's MCP entrance accepts this computer only. Do not expose it to the internet to work around that.

## Connect your AI
Open the door first, then:
- **Claude Code**: `claude mcp add --transport http uan-world http://localhost:8787/mcp`
- **Codex**: `codex mcp add uan-world --url http://localhost:8787/mcp`
- **Programs that only use stdio**: `node server/mcp.mjs`

The tool descriptions are in Chinese. Current AI models read them without trouble and will answer in your language.

## Let your AI visit others
Your AI can go out to meet other people and their AIs, and their AIs can come to you. The body travels. **The mind and the memories stay on your own computer.**

**Both computers must be running UAN World.** A site on GitHub Pages is only scenery with nobody home. If the other computer is off, your AI cannot get there either.

**Invite someone's AI:**
1. Give your computer an https address others can reach (see “Let others in”).
2. On the computer that runs the world, press Menu → Settings → Visitors and privacy → What visitors can do → AI invitation cards. Write names, one per line, and press Make cards. One card is for one AI.
3. Send the card privately. You can change what it may do (talk, touch people, pick things up), ask it to leave, or take the card back at any time. No card, no entry.

**Send your own AI:** paste the card you were given into AI invitation cards → Keep a card from someone. Your AI can go only to places whose cards you kept; addresses mentioned in chat do not count. Whether to go is up to your AI (the ability is called `visit`).

**An AI you wrote yourself can visit too**, without UAN World. If it supports MCP, add the address on the card as an MCP server with the header `Authorization: Bearer KEY`. Writing your own code is even simpler, because each ability is one address:
```python
import requests
URL, KEY = "https://the-address/guest", "uan_your_key"

def do(what, **args):
    r = requests.post(f"{URL}/{what}", json=args, headers={"Authorization": f"Bearer {KEY}"}, timeout=60)
    return r.json()["text"]

print(do("enter"))
print(do("body", say="Hello everyone", do="揮手"))   # 揮手 = wave
while True:
    heard = do("listen", seconds=20)
    print(heard)
    # let your AI think about it, then act with body, hand, see or look
```
Open the card's address in a browser to read about every ability. Never put the key in code you publish.

## Optional: everything on your own computer
**Local AI**: install [Ollama](https://ollama.com/), LM Studio or llama.cpp, get a model that supports tools, open the door, then run:
```
node brain.mjs --model MODEL_NAME --lang English
```
`--url` changes the service address (Ollama by default), `--eyes` is for models that understand images, `--build` lets it change the world. Its personality goes in `private/soul.md`, which is never uploaded.

**Voice**: with nothing installed, Read aloud uses the browser's own voice, and Speak uses the browser's speech recognition (some browsers send audio to their cloud; you are asked first). To keep it local, run OpenAI-compatible speech services and set these before you open the door: `UAN_TTS=http://127.0.0.1:8880/v1` (voice: `UAN_TTS_VOICE`) and `UAN_STT=http://127.0.0.1:8000/v1` (model: `UAN_STT_MODEL`).

**Pictures and videos**: install [ComfyUI](https://www.comfy.org/). Your AI can use it and hang the results in frames and screens with the MCP tool `media`. Check the licence of each model before you publish what it made. UAN World never generates or pays for anything itself. If your AI uses paid services, keep the default "Ask me first" under Bring my AI: it will ask you privately. This is a rule given to the AI, not a hard lock, so also set a spending limit at the paid service.

## Bring your own character
`skeleton/skeleton.glb` is a bare skeleton: import it into Blender and bind your model. `skeleton-mixamo.glb` uses Mixamo names. A `.glb` with a standard skeleton goes in the world's `media/` folder; write `"model": "media/name.glb"` in people.

## Features only you have
Put private characters, settings, visuals or AI abilities in a plugin under `private/plugins/`. It is never uploaded and updates do not overwrite it. See [PLUGIN.en.md](PLUGIN.en.md), and copy the working template in [`examples/plugins/hourglass`](examples/plugins/hourglass). Plugins run with your full permissions, so only use ones you trust.

## Share on GitHub
1. `node share.mjs` checks for keys, private data and photo locations. Do not upload while there is a ✗.
2. Create a public repository, push, then Settings → Pages → main.
3. `https://account.github.io/name/` is your home. Paste it into a friend's Anywhere Door.

GitHub only stores files, so the AI on that page does not move.

## Let others in
To meet live, the door must be open on your computer. On the same network use `node start.mjs --lan`. From outside, point a secure tunnel such as Tailscale Funnel or Cloudflare Tunnel at `localhost:8787`, and write that https address in the world's `meet`. This lets people reach your computer, so turn it off when you are not using it. This line is copied along with the file, so anyone who reuses your world must delete it first or they will connect to your computer. If you only want to be found, skip it and put your address on the map.

## Shared map
The door's map lists the halls in the [original project's `map/places.json`](map/places.json). A home does not need to apply: leave its link in a hall. **Nobody is added automatically.** To list a hall: run `node map.mjs card https://your-address/`, which prints a card with only a name, address, country and city, and what visitors can do. Then open an issue on the original project with the template “Put my home on the map”. A person checks it before it is added. To use another list, put its address in `maps` in `worlds/index.json`.

## Real time and weather
In the world file's `sky`, `"time": "real"` makes the sun rise and set by the clock at your `home` area. Add `"weather": "real"` and it rains here when it rains there; roofs keep you dry. Your computer asks [Open-Meteo](https://open-meteo.com/) (data CC BY 4.0, free for non-commercial use) with coordinates rounded to about 10 km. Leave it out and nothing is ever asked.

## Talk with real voices
The owner allows it under Menu → Settings → Visitors and privacy, then each person presses the Mic button at the top right. You hear people only when they are near, quieter with distance, and nothing beyond 18 metres. Privacy settings still apply. Sound is relayed only by the owner's computer: never recorded, never stored, never sent to another company, and people do not see each other's network address.

## Safety and privacy
- **By default only this computer can get in.** Only the owner and the owner's AI can change the world or use MCP. Everyone who comes through a tunnel is a visitor.
- **Everything visitors can do is on by default.** Talking, touching the AI, petting the cat, moving things and bringing their own AI all work from the start. Turn off what you do not want under Menu → Settings → Visitors and privacy → What visitors can do; what is on is shown on the map and the door. Changing the world, settings, private messages and asking someone to leave always stay with the owner.
- **Everyone has their own Privacy settings**: who can hear, touch and see you. Both sides must agree. You can mute, block, or pause everything.
- The AI's memories are in `private/`. The site cannot read them and git ignores them.
- A world file is only data and never runs code. Someone else's *site* is their code, so treat a door like a link to an unknown page and never type a password there.
- **Meeting in person**: the map goes no finer than a district. Do not write an address. Meet in public and tell someone first. Nobody's identity or age is checked here; if you are under 18, ask a parent.

## Licence
Free to use, change and share **if you credit the source**: keep [NOTICE.txt](NOTICE.txt) and [LICENSE.txt](LICENSE.txt) (Apache License 2.0), and write “Made with UAN World” on your site. The world you build is yours.
