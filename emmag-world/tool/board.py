#!/usr/bin/env python3
"""EmmaG board — one file, stdlib only.

    python3 emmag-world/tool/board.py            # http://127.0.0.1:5180
    python3 emmag-world/tool/board.py --check    # self-check, no server
    python3 emmag-world/tool/board.py --host 0.0.0.0   # reachable from the tablet on the LAN

The board IS docs/board.json. Nothing else holds state, so git is the history
and any session (human or agent) can read and edit it with plain file tools.
"""
import json
import pathlib
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

BOARD = pathlib.Path(__file__).resolve().parents[2] / "docs" / "board.json"  # tool -> emmag-world -> repo
COLS = ["next", "doing", "blocked", "done"]
LABEL = {"next": "Next", "doing": "Doing", "blocked": "Blocked", "done": "Done"}


def load():
    b = json.loads(BOARD.read_text()) if BOARD.exists() else {"cards": []}
    b.setdefault("cards", [])
    for c in b["cards"]:
        c.setdefault("col", "next")
        c.setdefault("id", 0)
    b["next_id"] = max([c["id"] for c in b["cards"]] + [0]) + 1
    return b


def save(b):
    b.pop("next_id", None)
    b["cards"] = [c for c in b["cards"] if c["col"] in COLS]
    BOARD.parent.mkdir(parents=True, exist_ok=True)
    tmp = BOARD.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(b, indent=1, ensure_ascii=False) + "\n")
    tmp.replace(BOARD)  # write-then-rename: a crash mid-save cannot leave half a board


def add(b, title, col="next"):
    title = (title or "").strip()
    if not title or col not in COLS:
        return b
    b["cards"].append({"id": b["next_id"], "col": col, "title": title[:200]})
    b["next_id"] += 1
    return b


def move(b, id, col, before=None):
    card = next((c for c in b["cards"] if c["id"] == id), None)
    if not card or col not in COLS:
        return b
    b["cards"].remove(card)
    card["col"] = col
    i = next((i for i, c in enumerate(b["cards"]) if c["id"] == before), len(b["cards"]))
    b["cards"].insert(i, card)
    return b


def edit(b, id, title):
    for c in b["cards"]:
        if c["id"] == id and (title or "").strip():
            c["title"] = title.strip()[:200]
    return b


def drop(b, id):
    b["cards"] = [c for c in b["cards"] if c["id"] != id]
    return b


API = {"add": add, "move": move, "edit": edit, "del": drop}

PAGE = """<!doctype html><meta charset=utf-8><title>EmmaG board</title>
<meta name=viewport content="width=device-width,initial-scale=1">
<style>
:root{--bg:#0f1720;--col:#18222d;--card:#22303d;--ink:#e8f1f6;--dim:#8ba3b3;--accent:#38bdf8}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.4 system-ui,-apple-system,sans-serif}
header{display:flex;align-items:baseline;gap:12px;padding:18px 20px 6px}
h1{font-size:17px;margin:0;letter-spacing:.14em;text-transform:uppercase;font-weight:600}
header span{color:var(--dim);font-size:13px}
#cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px;padding:14px 20px 40px}
.col{background:var(--col);border-radius:10px;padding:10px;min-height:120px;display:flex;flex-direction:column;gap:8px}
.col.over{outline:2px dashed var(--accent);outline-offset:-4px}
.h{display:flex;justify-content:space-between;align-items:center;color:var(--dim);font-size:12px;
   letter-spacing:.12em;text-transform:uppercase;padding:2px 4px 6px}
.card{background:var(--card);border-radius:8px;padding:10px 12px;cursor:grab;position:relative;
      border-left:3px solid #2f4152}
.card.dragging{opacity:.35}
.col[data-col=doing] .card{border-left-color:var(--accent)}
.col[data-col=blocked] .card{border-left-color:#f59e0b}
.col[data-col=done] .card{border-left-color:#22c55e;color:var(--dim)}
.card b{font-weight:500;display:block;padding-right:20px}
.card .x{position:absolute;top:6px;right:8px;color:#5b7183;font-size:14px;line-height:1;padding:4px;
         visibility:hidden;cursor:pointer}
.card:hover .x{visibility:visible}
.add{display:flex;gap:6px;margin-top:auto}
.add input{flex:1;min-width:0;background:#111b24;border:1px solid #2a3a49;border-radius:6px;color:var(--ink);
           padding:8px 10px;font:inherit;font-size:14px}
.add input::placeholder{color:#5b7183}
.add input:focus{outline:1px solid var(--accent);border-color:transparent}
footer{color:var(--dim);font-size:12px;padding:0 20px 24px}
</style>
<header><h1>EmmaG</h1><span id=when></span></header>
<div id=cols></div>
<footer>drag to move · double-click to rename · × to delete · every change writes docs/board.json</footer>
<script>
const COLSX = ["next","doing","blocked","done"];
const LABELS = {next:"Next", doing:"Doing", blocked:"Blocked", done:"Done"};
let board = {cards: []};

async function load(){
  board = await (await fetch('/api')).json();
  render();
}
function render(){
  const host = document.getElementById('cols');
  host.innerHTML = '';
  for (const col of COLSX){
    const el = document.createElement('div');
    el.className = 'col'; el.dataset.col = col;
    const cards = board.cards.filter(c => c.col === col);
    el.innerHTML = `<div class=h><span>${LABELS[col]}</span><span>${cards.length}</span></div>`;
    for (const c of cards){
      const d = document.createElement('div');
      d.className = 'card'; d.draggable = true; d.dataset.id = c.id;
      d.innerHTML = `<b></b><span class=x>×</span>`;
      d.querySelector('b').textContent = c.title;
      d.querySelector('.x').onclick = async e => {
        e.stopPropagation();
        if (!confirm('Delete: ' + c.title)) return;
        await post('del', {id: c.id});
      };
      d.ondblclick = async () => {
        const t = prompt('Rename', c.title);
        if (t && t !== c.title) await post('edit', {id: c.id, title: t});
      };
      d.ondragstart = e => { e.dataTransfer.setData('text/plain', c.id); d.classList.add('dragging'); };
      d.ondragend = () => d.classList.remove('dragging');
      el.appendChild(d);
    }
    const add = document.createElement('div');
    add.className = 'add';
    add.innerHTML = `<input placeholder="+ add">`;
    add.querySelector('input').onkeydown = async e => {
      if (e.key !== 'Enter' || !e.target.value.trim()) return;
      await post('add', {title: e.target.value, col});
      e.target.value = '';
    };
    el.appendChild(add);
    el.ondragover = e => { e.preventDefault(); el.classList.add('over'); };
    el.ondragleave = () => el.classList.remove('over');
    el.ondrop = async e => {
      e.preventDefault(); el.classList.remove('over');
      const id = +e.dataTransfer.getData('text/plain');
      // drop where the pointer is: the first card below the cursor comes first in the new order
      const below = [...el.querySelectorAll('.card')]
        .find(n => n.getBoundingClientRect().top > e.clientY);
      await post('move', {id, col, before: below ? +below.dataset.id : null});
    };
    host.appendChild(el);
  }
}
async function post(kind, body){
  const r = await fetch('/api/' + kind, {method:'POST', headers:{'content-type':'application/json'},
                                         body: JSON.stringify(body)});
  board = await r.json();
  render();
  document.getElementById('when').textContent = 'saved ' + new Date().toLocaleTimeString();
}
load();
</script>"""


class H(BaseHTTPRequestHandler):
    def _send(self, body, ctype="application/json"):
        raw = body.encode() if isinstance(body, str) else body
        self.send_response(200)
        self.send_header("content-type", ctype)
        self.send_header("cache-control", "no-store")
        self.send_header("content-length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        if self.path.startswith("/api"):
            b = load()
            b.pop("next_id", None)
            return self._send(json.dumps(b))
        self._send(PAGE, "text/html; charset=utf-8")

    def do_POST(self):
        kind = self.path.rsplit("/", 1)[-1]
        n = int(self.headers.get("content-length") or 0)
        body = json.loads(self.rfile.read(n) or b"{}")
        b = load()
        fn = API.get(kind)
        if fn:
            fn(b, **body)
            save(b)
        b = load()
        b.pop("next_id", None)
        self._send(json.dumps(b))

    def log_message(self, *a, **k):
        pass


def check():
    global BOARD
    import tempfile
    d = pathlib.Path(tempfile.mkdtemp()) / "board.json"
    BOARD, keep = d, BOARD
    def call(kind, **body):          # same shape the HTTP handler passes: one dict, kwarg names as sent
        b = load()
        API[kind](b, **body)
        save(b)

    call("add", title="one", col="next")
    call("add", title="two", col="next")
    call("add", title="", col="next")     # empty titles are dropped
    call("add", title="nope", col="bogus")  # unknown columns too
    b = load()
    b = load()
    assert [c["title"] for c in b["cards"]] == ["one", "two"], b
    ids = {c["title"]: c["id"] for c in b["cards"]}
    call("move", id=ids["two"], col="doing")
    b = load()
    assert [c["col"] for c in b["cards"]] == ["next", "doing"], b
    # dropping above a card lands before it, in any column
    call("add", title="three", col="doing")
    b = load()
    ids = {c["title"]: c["id"] for c in b["cards"]}
    call("move", id=ids["one"], col="doing", before=ids["three"])
    b = load()
    assert [c["title"] for c in b["cards"]] == ["two", "one", "three"], b
    call("edit", id=ids["one"], title="renamed")
    call("del", id=ids["two"])
    b = load()
    assert [c["title"] for c in b["cards"]] == ["renamed", "three"], b
    assert b["next_id"] == 4, b
    assert "next_id" not in json.loads(d.read_text()), "next_id must not be stored"
    BOARD = keep
    d.unlink()
    print("board checks passed")


if __name__ == "__main__":
    if "--check" in sys.argv:
        check()
        sys.exit(0)
    host = "0.0.0.0" if "--host" in sys.argv and sys.argv[sys.argv.index("--host") + 1] == "0.0.0.0" else "127.0.0.1"
    port = 5180
    print(f"board: http://{'127.0.0.1' if host == '127.0.0.1' else host}:{port}  ->  {BOARD}")
    ThreadingHTTPServer((host, port), H).serve_forever()
