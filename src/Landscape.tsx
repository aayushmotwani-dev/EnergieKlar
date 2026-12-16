// Original vector artwork. All geometry is local and can scale with the card.
function Tree({ x, y, h, c }: { x: number; y: number; h: number; c: string }) {
  return (
    <g transform={"translate(" + x + " " + y + ") scale(" + h / 100 + ")"}>
      <path
        fill={c}
        d="M-2 0v-24h-22l13-25h-8l13-26h-6L0-100l12 25H6l13 26h-8l13 25H2V0z"
      />
      <path d="M0-94L-10-76h6l-12 25h8l-13 25H0" fill="#ffffff" opacity=".1" />
    </g>
  );
}
export function Landscape() {
  return (
    <svg
      className="scene"
      viewBox="0 0 480 320"
      fill="none"
      aria-hidden="true"
      preserveAspectRatio="xMaxYMax meet"
    >
      <defs>
        <linearGradient id="lawn" x1="0" x2="1" y1=".1" y2=".6">
          <stop stopColor="#bcd961" />
          <stop offset="1" stopColor="#76b772" />
        </linearGradient>
        <linearGradient id="roof" x2=".95" y2="1">
          <stop stopColor="#55565a" />
          <stop offset="1" stopColor="#2f3033" />
        </linearGradient>
        <linearGradient id="shadow" x1="0" x2="1" y2=".9">
          <stop stopColor="#558e61" />
          <stop offset="1" stopColor="#75b379" />
        </linearGradient>
      </defs>
      <g className="daySky">
        <circle cx="345" cy="93" r="78" fill="#fff3ba" opacity=".23" />
        <circle cx="345" cy="93" r="62" fill="#fff6c1" opacity=".5" />
        <circle cx="345" cy="93" r="52" fill="#ffda74" />
        <path
          d="M350 119q5-10 18-9 10-19 31-10 16-1 19 10 16-4 22 9zM147 83q7-6 15-6 8-20 29-8 9-2 16 6 14 0 18 8Z"
          fill="#fff"
          opacity=".76"
        />
        <g stroke="#316960" strokeWidth="2.1" strokeLinecap="round">
          <path d="M260 67q6-1 9 5 1-7 8-9M279 48q4-1 7 3 2-6 7-6M237 53q4-1 7 4 2-5 7-6" />
        </g>
      </g>
      <g className="nightSky">
        <circle cx="359" cy="75" r="62" fill="#adfaff" opacity=".055" />
        <circle cx="359" cy="75" r="44" fill="#adfaff" opacity=".09" />
        <path d="M373 47a32 32 0 1 0 17 39 30 30 0 0 1-17-39Z" fill="#fff4cc" />
        {[
          [116, 62],
          [166, 107],
          [173, 34],
          [211, 76],
          [259, 37],
          [292, 93],
          [312, 26],
          [419, 46],
          [446, 87],
          [398, 125],
          [75, 125],
          [242, 109],
          [457, 22],
          [199, 118],
        ].map(([x, y], i) => (
          <circle
            key={x}
            cx={x}
            cy={y}
            r={i % 3 === 0 ? 1.9 : 1.15}
            fill="#d4f7ff"
            opacity=".85"
          />
        ))}
        <path
          fill="#fff2bf"
          d="M212 36l2 6 6 2-6 2-2 6-2-6-6-2 6-2Zm86 19 1 4 4 1-4 1-1 4-1-4-4-1 4-1Zm126 16 1.5 5 5 1.5-5 1.5-1.5 5-1.5-5-5-1.5 5-1.5Z"
        />
      </g>
      <path
        d="M0 320Q95 124 189 149T300 145Q341 127 387 141T480 112V320H30"
        fill="#a0d4bd"
      />
      <path
        d="M0 320Q95 175 180 189T329 172Q396 126 480 148V320H10Z"
        fill="#71bba2"
      />
      <g fill="#fafff0" stroke="#fafff0" strokeLinejoin="round" strokeWidth="2">
        {[
          [142, 125, 1],
          [112, 161, 0.63],
        ].map(([x, y, s]) => (
          <g
            key={x}
            transform={"translate(" + x + " " + y + ") scale(" + s + ")"}
          >
            <path d="M0 0L-2 91H2Z" />
            <circle r="3.3" />
            {[14, 134, 254].map((a) => (
              <path
                key={a}
                transform={"rotate(" + a + ")"}
                d="M0-2l-2-15 2-27 2 28z"
              />
            ))}
          </g>
        ))}
      </g>
      <path d="M0 320Q134 201 266 205T480 157V320H0" fill="#50a184" />
      {[395, 410, 438, 454, 465, 482].map((x, i) => (
        <Tree
          x={x}
          y={226 + i * 3}
          h={[83, 107, 79, 132, 119, 164][i]}
          c={["#458f76", "#2d8066", "#387b60"][i % 3]}
          key={x}
        />
      ))}
      <path
        d="M0 320Q65 245 170 230T346 216Q403 204 480 227V320Z"
        fill="url(#lawn)"
      />
      <path
        d="M168 255L311 222 408 235 480 271V301L330 288Z"
        fill="url(#shadow)"
      />
      <path d="M241 263L414 231 403 237 253 268 183 257Z" fill="#538c67" />
      <path d="M316 128V96L332 93 343 96V135" fill="#f8efda" />
      <path d="M332 93L343 96V135L332 130" fill="#b5caba" />
      <path d="M178 192L213 139 253 195V265L178 249Z" fill="#fff9e9" />
      <path d="M253 196L401 174V235L253 265Z" fill="#d2dfcc" />
      <path
        d="M178 192L211 140 261 194 253 202 222 155 178 206Z"
        fill="#c6d6c6"
      />
      <path d="M178 198L213 146 253 202V265L178 249Z" fill="#fff9e9" />
      <path
        d="M165 194L211 128 348 110 414 177 254 204 211 143 174 197Z"
        fill="url(#roof)"
      />
      <path
        d="M165 194L211 128 258 198 254 204 211 143 174 197Z"
        fill="#39393a"
      />
      <path d="M254 204L414 177V183L254 210Z" fill="#232325" />
      <path
        d="M235 134L340 120 389 172 273 191Z"
        fill="#214555"
        stroke="#83a6a4"
        strokeWidth="1.8"
      />
      <g stroke="#88acb2" strokeWidth="1.05" opacity=".85">
        {[1, 2, 3, 4, 5].map((i) => (
          <path
            key={i}
            d={
              "M" +
              (235 + (105 * i) / 6) +
              " " +
              (134 - (14 * i) / 6) +
              "L" +
              (273 + (116 * i) / 6) +
              " " +
              (191 - (19 * i) / 6)
            }
          />
        ))}
        <path d="M247 152L356 137M260 171L372 154" />
      </g>
      <path d="M203 176v19l18 3v-20Z" fill="#39393a" />
      <path d="M206 179v13l12 2v-13" fill="#f8cd76" />
      <path d="M192 252v-43l24 4v44Z" fill="#39393a" />
      <path d="M196 252v-38l16 3v39Z" fill="#ea1b0a" />
      <path d="M223 215l21 4v25l-21-4Z" fill="#39393a" />
      <path d="M226 219l15 3v18l-15-3Z" fill="#f3c781" />
      <path d="M265 216L316 207V252L265 262Z" fill="#39393a" />
      <path d="M269 219L312 211V249L269 257Z" fill="#9fc7bf" />
      <path d="M269 219L312 211 269 255Z" fill="#73a6a0" />
      <path d="M290 213V255" stroke="#39393a" strokeWidth="3.5" />
      {[337, 366].map((x) => (
        <g
          key={x}
          transform={"translate(" + x + " " + (x === 337 ? 205 : 200) + ")"}
        >
          <path d="M0 0l22-4v24L0 24z" fill="#39393a" />
          <path d="M3 3l16-3v17L3 20Z" fill="#f8cc78" />
        </g>
      ))}
      <path
        d="M184 251l34 7-7 5-35-7zM172 259l36 7-8 5-39-8zM155 266l39 9-8 5-43-10z"
        fill="#f6e8c1"
      />
      <Tree x={165} y={262} h={97} c="#28765a" />
      <Tree x={138} y={274} h={73} c="#135344" />
      <Tree x={422} y={265} h={110} c="#195e4e" />
      <Tree x={454} y={268} h={148} c="#104f40" />
      <path
        d="M0 320Q93 269 188 284T360 263Q423 232 480 242V320Z"
        fill="#479563"
      />
      <path d="M0 320Q136 257 284 300T480 273V320Z" fill="#88c56e" />
      <path
        d="M222 320Q243 296 268 306Q289 276 309 285Q341 243 380 265Q416 220 450 246Q465 226 480 229V320Z"
        fill="#18654b"
      />
      <path
        d="M299 320Q328 286 353 302Q371 269 402 277Q423 250 442 274Q461 259 480 265V320Z"
        fill="#0c463a"
      />
      <g fill="#dbe48e">
        {[64, 78, 94, 105, 126, 150, 194, 225].map((x, i) => (
          <ellipse key={x} cx={x} cy={310 - (i % 3) * 7} rx="3.2" ry="1.9" />
        ))}
      </g>
    </svg>
  );
}
