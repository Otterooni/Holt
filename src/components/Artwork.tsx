import {
  createMemo,
  createSignal,
  createUniqueId,
  Match,
  Show,
  Switch,
} from "solid-js";

const ACCENTS = [
  "#94e2d5",
  "#a6e3a1",
  "#f9e2af",
  "#f38ba8",
  "#89b4fa",
  "#cba6f7",
  "#fab387",
];

const BASES = ["#1e1e2e", "#313244", "#45475a"];

const DIAGONALS = [
  { x1: "0", y1: "0", x2: "1", y2: "1" },
  { x1: "1", y1: "0", x2: "0", y2: "1" },
  { x1: "0", y1: "1", x2: "1", y2: "0" },
  { x1: "1", y1: "1", x2: "0", y2: "0" },
];

const stringHash = (value: string) => {
  let hash = 0x811c9dc5;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }

  return hash >>> 0;
};

const nibble = (hash: number, shift: number) => (hash >>> shift) & 7;

const BandShapes = (props: { hash: number; accent: string }) => {
  const angle = -38 + (nibble(props.hash, 3) % 3) * 12;
  const offset = 10 + (nibble(props.hash, 6) % 4) * 8;
  const thickness = 22 + (nibble(props.hash, 9) % 4) * 7;

  return (
    <g transform={`rotate(${angle} 50 50)`}>
      <rect
        x="-60"
        y={offset}
        width="220"
        height={thickness}
        fill={props.accent}
        opacity="0.95"
      />
      <rect
        x="-60"
        y={offset + thickness}
        width="220"
        height={thickness * 0.6}
        fill={props.accent}
        opacity="0.26"
      />
      <rect
        x="-60"
        y={offset - thickness * 0.55}
        width="220"
        height={thickness * 0.5}
        fill={props.accent}
        opacity="0.5"
      />
    </g>
  );
};

const ArcShapes = (props: { hash: number; accent: string }) => {
  const cx = nibble(props.hash, 3) % 2 === 0 ? 0 : 100;
  const cy = nibble(props.hash, 6) % 2 === 0 ? 0 : 100;
  const inner = 26 + (nibble(props.hash, 9) % 3) * 6;
  const spread = 14 + nibble(props.hash, 12) * 2;
  const radii = [inner, inner + spread, inner + spread * 2];

  return (
    <>
      <circle
        cx={cx}
        cy={cy}
        r={radii[0]}
        fill="none"
        stroke={props.accent}
        stroke-width="17"
        opacity="0.9"
      />
      <circle
        cx={cx}
        cy={cy}
        r={radii[1]}
        fill="none"
        stroke={props.accent}
        stroke-width="12"
        opacity="0.5"
      />
      <circle
        cx={cx}
        cy={cy}
        r={radii[2]}
        fill="none"
        stroke={props.accent}
        stroke-width="7"
        opacity="0.32"
      />
      <rect
        x={cx === 0 ? 62 : 0}
        y={cy === 0 ? 62 : 0}
        width="38"
        height="38"
        fill={props.accent}
        opacity="0.16"
      />
    </>
  );
};

const GridShapes = (props: { hash: number; accents: string[] }) => {
  const blocks = createMemo(() => {
    const shift = nibble(props.hash, 5) % 4;
    const fills = [
      props.accents[0],
      "none",
      props.accents[1],
      props.accents[0],
    ];
    const opacities = [1, 1, 0.6, 0.25];

    return [0, 1, 2, 3].map((index) => ({
      x: (index % 2) * 50,
      y: Math.floor(index / 2) * 50,
      fill: fills[(index + shift) % 4],
      opacity: opacities[(index + shift) % 4],
    }));
  });

  const disc = () => 20 + (nibble(props.hash, 11) % 3) * 6;

  return (
    <>
      {blocks().map((block) => (
        <rect
          x={block.x}
          y={block.y}
          width="50"
          height="50"
          fill={block.fill}
          opacity={block.opacity}
        />
      ))}
      <circle
        cx="50"
        cy="50"
        r={disc()}
        fill={props.accents[0]}
        opacity="0.38"
      />
    </>
  );
};

const GeneratedCover = (props: {
  kind: "album" | "playlist";
  seed: string;
}) => {
  const hash = createMemo(() => stringHash(props.seed));

  const variant = createMemo(() =>
    props.kind === "playlist" ? "grid" : hash() % 2 === 0 ? "bands" : "arcs",
  );

  const base = createMemo(() =>
    props.kind === "playlist" ? BASES[1] : BASES[hash() % 3],
  );

  const accents = createMemo(() => {
    const value = hash();
    const first = value % ACCENTS.length;
    const second =
      (first + 1 + ((value >>> 4) % (ACCENTS.length - 1))) % ACCENTS.length;

    return [ACCENTS[first], ACCENTS[second]];
  });

  const gradientId = createUniqueId();
  const axis = createMemo(() => DIAGONALS[hash() % DIAGONALS.length]);

  return (
    <svg
      class="size-full"
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      role="presentation"
    >
      <defs>
        <linearGradient
          id={gradientId}
          x1={axis().x1}
          y1={axis().y1}
          x2={axis().x2}
          y2={axis().y2}
        >
          <stop offset="0%" stop-color={accents()[0]} stop-opacity="0.95" />
          <stop offset="60%" stop-color={accents()[1]} stop-opacity="0.6" />
          <stop offset="100%" stop-color={base()} stop-opacity="1" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill={base()} />
      <rect width="100" height="100" fill={`url(#${gradientId})`} />
      <Switch fallback={<GridShapes hash={hash()} accents={accents()} />}>
        <Match when={variant() === "bands"}>
          <BandShapes hash={hash()} accent={accents()[0]} />
        </Match>
        <Match when={variant() === "arcs"}>
          <ArcShapes hash={hash()} accent={accents()[0]} />
        </Match>
      </Switch>
    </svg>
  );
};

export const Artwork = (props: {
  src?: string;
  alt: string;
  kind: "album" | "playlist";
  class?: string;
  seed?: string;
}) => {
  const [failed, setFailed] = createSignal(false);

  const seed = createMemo(() => props.seed ?? props.alt);
  const showImage = createMemo(() => Boolean(props.src) && !failed());

  return (
    <div class={`shrink-0 overflow-hidden ${props.class ?? ""}`}>
      <Show
        when={showImage()}
        fallback={<GeneratedCover kind={props.kind} seed={seed()} />}
      >
        <img
          class="size-full object-cover"
          src={props.src}
          alt={props.alt}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      </Show>
    </div>
  );
};

export default Artwork;
