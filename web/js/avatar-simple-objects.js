// Simple drawn objects for the avatars (used with avatar-polish.js): the same thick outline and flat colours as the students.
// Each is drawn straight onto the avatar's 240 by 240 grid, in the same places and with the same reactions as avatar-objects.js.
// The dressing room's shelf shows the same drawings (tile below). The detailed Gemini pictures appear on quotes and text pages.
Object.assign(AvatarPolish, {
  // One dagger, floating with "the handle toward my hand" (Act 2, Scene 1). The guard is at 0, 0 and the blade points up.
  dagger() {
    const A = this;
    return A.p("M-9 -4L-9 -58L0 -82L9 -58V-4Z", "#DCE5EF", 4.5) + A.p("M1 -76L7 -58V-6H1Z", "#94A3B8", 0) + A.line("M0 -10V-60", "#64748B", 2.5)
      + A.p("M-7 -52L0 -78L7 -57V-44Q5 -36 3 -43Q0 -30 -2 -41Q-5 -34 -7 -42Z", "#B91C1C", 0) + A.p("M-4 -30q3 -7 5 0a2.8 2.8 0 0 1 -5 0Z", "#B91C1C", 0)
      + A.p("M-6 4H6L5 30H-5Z", "#6B3E1F", 4.5) + A.line("M-4 12L4 9M-4 20L4 17M-3 28L4 25", "#B07A45", 2.6)
      + A.p("M-23 -5Q0 2 23 -5Q27 2 21 6Q0 9 -21 6Q-27 2 -23 -5Z", "#F5B92E", 4.5) + A.o(0, 35, 8, 7.5, "#F5B92E", 4) + A.o(0, 35, 3, 3, "#E11D5B");
  },

  raven() {
    const A = this;
    return `<g transform="translate(0 4)">` + A.p("M214 184L236 214L222 212L214 222L202 190Z", "#1B2340", 4.5) + A.p("M172 142C168 122 184 108 200 114C214 120 218 140 220 162C222 186 206 200 190 194C176 188 176 166 172 142Z", "#2B3560", 5)
      + A.p("M192 146C206 144 220 164 220 192C204 192 190 172 192 146Z", "#1B2340", 4) + A.line("M202 160q8 8 10 18", "#53609B", 3.5) + A.p("M176 126L154 134L176 141Z", "#F5B92E", 4) + A.o(188, 129, 5, 5.5, "#fff") + A.o(187, 129.5, 2.8, 3.3, "#24130B") + A.line("M190 196v8M200 196v8", "#C77F12", 4.5) + "</g>";
  },

  // A drawing turned about its own middle, which is 0, 0.
  turned(x, y, turn, svg) { return `<g transform="translate(${x} ${y}) rotate(${turn})">${svg}</g>`; },
  // A little head and shoulders, for the photograph, the locket and the portrait.
  bust(skin, hair, dress) {
    const A = this;
    return A.p("M-26 40C-26 20 -14 14 0 14C14 14 26 20 26 40Z", dress, 3.5) + A.p("M-15 -2C-18 -26 18 -26 15 -2C17 8 12 14 0 14C-12 14 -17 8 -15 -2Z", hair, 3.5)
      + A.p("M-5 8H5V17Q0 21 -5 17Z", skin, 0) + A.o(0, 0, 10, 11.5, skin) + A.p("M-10.500 -1Q-8 -13 0 -10Q8 -13 10.500 -1Q10 -16 0 -16Q-10 -16 -10.500 -1Z", hair, 0);
  },

  SIMPLE: {
    decanter: (A) => A.shape("M136 156L150 146H174L188 156V208Q188 214 182 214H142Q136 214 136 208Z", "#DCEBF5",
        A.f("M130 172H196V220H130Z", "#A3153F") + A.f("M170 172H196V220H170Z", "#7B0F33") + A.line("M137 172H187", "#D9446B", 4)
        + A.line("M136 176L162 212M162 172L188 208M188 176L162 212M162 172L136 208", "#FFFFFF", 2.4, 0.55) + A.line("M143 160V200", "#FFFFFF", 4.5, 0.8))
      + A.p("M153 132H171V146H153Z", "#DCEBF5", 4.5) + A.p("M150 126H174V134H150Z", "#F8FCFF", 4.2) + A.p("M162 102L175 110L171 126H153L149 110Z", "#F8FCFF", 4.5) + A.line("M162 106L157 122M162 106L168 122", "#A9C6DA", 2.6)
      + A.shape("M204 176H232C232 192 226 197 218 197C210 197 204 192 204 176Z", "#EEF6FB", A.f("M198 185H238V202H198Z", "#A3153F"), undefined, 4) + A.line("M218 197V211M208 213H228", A.INK, 5),
    ring: (A) => A.shape("M160 100H238Q242 100 242 104V148H156V104Q156 100 160 100Z", "#C8203F", A.f("M166 110H232V152H166Z", "#FBE3E6") + A.f("M166 110H232V118H166Z", "#EDBFC6"))
      + A.o(199, 144, 15, 16, "none", 12) + `<ellipse cx="199" cy="144" rx="15" ry="16" fill="none" stroke="#F5B92E" stroke-width="5"/>`
      + A.p("M188 112H210L217 120L199 135L181 120Z", "#DDF5FF", 4) + A.line("M183 120H215M193 114L199 131L205 114", "#7CC4E6", 2.6)
      + A.shape("M154 148H244V178Q244 184 238 184H160Q154 184 154 178Z", "#C8203F", A.f("M150 172H248V190H150Z", "#96142E") + A.line("M162 157H188", "#EE6A80", 4)) + A.o(199, 158, 5, 5, "#F5B92E", 3.5),
    photo: (A) => A.turned(202, 134, 8, A.shape("M-34 -46H34V46H-34Z", "#FBF3DF", A.f("M22 -46H34V46H22Z", "#E9D9B4") + A.f("M-34 36H34V46H-34Z", "#E9D9B4"))
      + A.shape("M-25 -37H25V26H-25Z", "#C9A070", `<g transform="translate(0 -4)">${A.bust("#F3DDBB", "#5B3A22", "#7D5534")}${A.o(0, -20, 7, 6, "#5B3A22", 3)}</g>`, undefined, 3.5)),
    paper: (A) => A.turned(120, 182, 3, A.shape("M-56 -50H56V60H-56Z", "#F7F1E1", A.f("M2 -50H56V60H2Z", "#E9DFC6")) + `<text x="0" y="-31" text-anchor="middle" font-family="Georgia, serif" font-weight="900" font-size="16.500" fill="${A.INK}">TITANIC</text>`
      + A.line("M-46 -23H46", A.INK, 3.5) + A.shape("M-46 -15H-6V18H-46Z", "#9CC5DA", A.f("M-50 6H0V20H-50Z", "#3F7E9E") + A.f("M-42 0H-10L-14 9H-38Z", A.INK) + A.line("M-33 -2V-8M-26 -2V-8M-19 -2V-8", "#D9791F", 4), undefined, 3.5)
      + A.line("M8 -12H44M8 -2H44M8 8H36M8 18H44M-44 28H-8M8 28H40", "#A3947A", 3.6)),
    vial: (A) => A.shape("M184 98H210V166Q210 180 197 180Q184 180 184 166Z", "#EFE7FB", A.f("M180 118H214V184H180Z", "#9333EA") + A.f("M202 118H214V184H202Z", "#6B21A8") + A.line("M184 118H210", "#D8B4FE", 4) + A.line("M191 104V152", "#FFFFFF", 4, 0.7))
      + A.p("M180 91H214V100H180Z", "#FBF8FF", 4.5) + A.p("M187 77H207L205 91H189Z", "#B9804A", 4.5) + A.o(200, 136, 3, 3, "#E9D5FF") + A.o(194, 147, 2.2, 2.2, "#E9D5FF"),
    cane: (A) => A.turned(188, 146, 14, A.shape("M-8 62V-28L-3 -20L1 -34L8 -24V62Z", "#7A4424", A.f("M2 -40H12V62H2Z", "#552C15") + A.line("M-3 -10V20", "#B07A45", 3)))
      + A.turned(214, 64, -28, A.shape("M-8 34V-26H8V28L3 22L-1 38Z", "#7A4424", A.f("M2 -30H12V40H2Z", "#552C15")) + A.p("M-10 -26H10V-16H-10Z", "#F5B92E", 4.5) + A.shape("M-13 -38A13 13 0 1 1 13 -38A13 13 0 1 1 -13 -38Z", "#F5B92E", A.f("M3 -54H16V-20H3Z", "#D08F1A") + A.line("M-6 -42q1 -4 5 -4", "#FFE9A8", 3))),
    will: (A) => A.shape("M58 142Q58 137 63 137H177Q182 137 182 142V232H58Z", "#F5E8C8", A.f("M58 142L108 190L58 232Z", "#E6D3A3") + A.f("M182 142L132 190L182 232Z", "#E6D3A3"))
      + A.p("M61 139L113 184Q120 190 127 184L179 139Z", "#FBF3DC", 4.5) + A.shape("M104 184A16 15 0 1 1 136 184A16 15 0 1 1 104 184Z", "#CF2340", A.f("M122 160H140V204H122Z", "#A0152E") + A.line("M111 179q2 -5 7 -6", "#F27C8D", 3)) + A.line("M115 188L120 178L125 188M117 185H123", "#FBD5DA", 2.6),
    goldcrown: (A) => A.turned(200, 70, 6, A.shape("M-42 24L-50 -24L-26 -2L0 -36L26 -2L50 -24L42 24Q0 34 -42 24Z", "#F5B92E", A.f("M14 -40H60V40H22Z", "#DB9A1C") + A.line("M-37 -4L-33 10", "#FFE9A8", 5) + A.line("M-46 10Q0 22 46 10", "#B4740F", 3.2))
      + A.o(-50, -26, 5.5, 5.5, "#FFD966", 4) + A.o(0, -38, 6.5, 6.5, "#FFD966", 4) + A.o(50, -26, 5.5, 5.5, "#FFD966", 4) + A.o(0, 21, 5, 4.5, "#E11D5B", 3) + A.o(-23, 19, 3.8, 3.8, "#38BDF8", 3) + A.o(23, 19, 3.8, 3.8, "#38BDF8", 3)),
    candle: (A) => A.p("M238 184Q256 178 246 168Q238 164 236 172", "none", 11) + A.line("M238 184Q256 178 246 168Q238 164 236 172", "#D9981C", 4.5)
      + A.shape("M187 128Q194 134 201 128Q208 124 215 130V184H187Z", "#FBF1D8", A.f("M205 120H220V190H205Z", "#E8D3A2")) + A.line("M194 132V144M208 132V140", "#E2C88F", 3) + A.line("M201 128V120", A.INK, 3.5)
      + A.p("M201 124C190 116 192 104 202 90C212 104 214 116 201 124Z", "#F97316", 4.5) + A.p("M201 121C195 116 197 110 202 103C207 110 208 116 201 121Z", "#FDE68A", 0)
      + A.shape("M160 180Q201 190 242 180Q240 196 222 198H180Q162 196 160 180Z", "#F5B92E", A.f("M212 176H250V204H212Z", "#D9981C") + A.line("M172 188H190", "#FFE9A8", 3.5)),
    book: (A) => A.turned(200, 150, 5, A.shape("M-34 -46H40V46H-34Z", "#FBF1D8", A.line("M36 -46V46M31 -46V46", "#D8C08F", 2.4)) + A.shape("M-40 -50H30V50H-40Z", "#8A3B22", A.f("M-40 -50H-26V50H-40Z", "#642613") + A.line("M-19 -42H22V42H-19Z", "#E0A93A", 3.2))
      + A.p("M2 -8C-4 -13 -14 -9 -13 2C-12 12 -4 18 2 14C8 18 16 12 17 2C18 -9 8 -13 2 -8Z", "#D0243C", 3.5) + A.line("M2 -8Q2 -15 6 -18", A.INK, 3.5) + A.p("M5 -14Q12 -22 18 -16Q13 -9 5 -14Z", "#4FA35A", 2.6) + A.line("M-7 -1q1 -3 4 -3", "#F7A1AC", 2.6)),
    locket: (A) => A.p("M114 184h12v8h-12Z", "#F5B92E", 4) + A.shape("M96 212A24 26 0 1 1 144 212A24 26 0 1 1 96 212Z", "#F5B92E", A.f("M124 180H150V244H130Z", "#D9981C"))
      + A.shape("M103 212A17 19 0 1 1 137 212A17 19 0 1 1 103 212Z", "#BFE3F2", `<g transform="translate(120 211) scale(.72)">${A.bust("#F6D0AE", "#6B3E1F", "#33548F")}</g>`, undefined, 3.8),
    instruments: (A) => A.line("M184 212V104M184 104H200M240 212V104M240 104H226", A.INK, 11) + A.line("M184 212V104M184 104H200M240 212V104M240 104H226", "#E0A93A", 4.5) + A.o(203, 104, 7, 7, "#F5B92E", 4) + A.o(223, 104, 7, 7, "#F5B92E", 4)
      + A.shape("M192 150H232V206Q232 214 224 214H200Q192 214 192 206Z", "#DDF3F8", A.f("M188 172H236V218H188Z", "#38A7BF") + A.f("M218 172H236V218H218Z", "#237F96") + A.line("M200 158V192", "#FFFFFF", 4, 0.7)) + A.p("M188 143H236V152H188Z", "#7A4424", 4.5) + A.line("M212 143V124", A.INK, 5) + A.p("M172 208H252V218H172Z", "#7A4424", 4.5),
    fire: (A) => A.p("M120 128C130 146 152 158 150 186C149 206 136 214 120 214C104 214 91 206 90 186C89 170 100 164 103 150C110 152 112 156 113 160C120 150 122 140 120 128Z", "#EF5A1A", 4.8)
      + A.p("M121 156C126 168 139 174 138 190C137 204 130 210 120 210C110 210 103 204 102 192C102 182 108 180 110 172Q115 174 116 178Q121 168 121 156Z", "#FBA524", 0) + A.p("M120 180C124 188 130 190 129 198C128 206 125 209 120 209C115 209 111 206 111 199C111 192 118 190 120 180Z", "#FFF0A8", 0)
      + A.line("M88 222L152 208M88 208L152 222", A.INK, 17) + A.line("M88 222L152 208M88 208L152 222", "#8A5128", 8.5) + A.line("M92 208.500L108 212M132 210.500L148 207", "#C08A55", 3),
    camera: (A) => A.p("M96 164L101 148H139L144 164Z", "#D5DCE6", 4.8) + A.p("M74 156h16v8h-16Z", "#D5DCE6", 4) + A.shape("M68 162H172Q178 162 178 168V214Q178 220 172 220H68Q62 220 62 214V168Q62 162 68 162Z", "#33333D", A.f("M58 158H184V175H58Z", "#D5DCE6") + A.line("M58 176H184", A.INK, 3.5) + A.f("M150 178H184V224H150Z", "#22222A"))
      + A.o(120, 193, 24, 24, "#D5DCE6", 4.8) + A.o(120, 193, 16.5, 16.5, "#27314F", 3.8) + A.o(120, 193, 8.500, 8.500, "#5167A8") + A.line("M110 187q3 -5 8 -6", "#FFFFFF", 3.2) + A.o(156, 169, 4.5, 3.5, "#EF4444", 3),
    // An early "candlestick" telephone: the stand here, and the earpiece in the hand.
    phone: (A) => A.p("M10 220C10 204 24 198 40 198C56 198 70 204 70 220V230H10Z", "#33333D", 4.8) + A.line("M18 218Q24 206 38 205", "#71717A", 3.5)
      + A.p("M34 132H46V200H34Z", "#33333D", 4.5) + A.p("M30 190H50V200H30Z", "#E0A93A", 4) + A.p("M29 126H51V136H29Z", "#E0A93A", 4)
      + A.p("M32 118C32 106 40 102 46 104L66 92Q80 108 70 130L48 124Q34 130 32 118Z", "#33333D", 4.8) + A.turned(69, 111, -20, A.o(0, 0, 8, 20, "#E0A93A", 4.5) + A.o(0, 0, 3.5, 11, "#33333D"))
      + A.p("M46 158H58Q64 158 64 166H58Q58 164 54 164H46Z", "#E0A93A", 3.5),
    rifle: (A) => A.turned(194, 116, 24, A.shape("M-5 -64L0 -106L5 -64Z", "#E2E8F0", A.f("M1 -110H8V-60H1Z", "#A3B1C4")) + A.p("M-9 -66H9V-58H-9Z", "#64748B", 4.2) + A.p("M-4 -58H4V-30H-4Z", "#64748B", 4.2) + A.shape("M-9 -34H9L12 130H-12Z", "#8A5128", A.f("M2 -40H16V130H2Z", "#653816")) + A.line("M-9 -12H9", A.INK, 5)),
    // Ozymandias: a fallen pharaoh's head in a striped headcloth, cracked and sinking into the sand.
    stoneface: (A) => A.shape("M104 190L116 96C120 56 140 40 170 40C200 40 220 56 224 96L236 190L200 182H140Z", "#D9B27A",
        A.line("M108 178L134 166M111 158L137 146M114 138L138 126M117 118L139 106M232 178L206 166M229 158L203 146M226 138L202 126M223 118L201 106", "#A67C45", 7) + A.f("M200 40H240V194H212Z", "#000000", 0.12))
      + A.shape("M140 92C140 72 154 66 170 66C186 66 200 72 200 92V122C200 144 186 158 170 158C154 158 140 144 140 122Z", "#E8C690", A.f("M186 60H204V162H180C196 140 192 100 186 60Z", "#C99F64"))
      + A.p("M136 90Q170 68 204 90L201 76Q170 54 139 76Z", "#C0965C", 4) + A.p("M165 60Q162 44 170 38Q178 44 175 60Z", "#C0965C", 4)
      + A.line("M149 96Q156 92 163 96M177 96Q184 92 191 96", A.INK, 4) + A.line("M150 106Q156 110 162 106M178 106Q184 110 190 106", A.INK, 4)
      + A.line("M170 104V122Q167 127 174 127", "#A67C45", 3.8) + A.line("M157 140Q170 136 183 140", A.INK, 4.2) + A.p("M163 158H177L174 184H166Z", "#C99F64", 4.2) + A.line("M165 166H175M166 175H174", "#A67C45", 2.6)
      + A.line("M190 44L183 66L193 78L188 90", A.INK, 3.8),
    portrait: (A) => A.shape("M122 28H220V166H122Z", "#F5B92E", A.f("M122 150H220V166H122ZM204 28H220V166H204Z", "#D08F1A") + A.line("M130 60V36H160", "#FFE9A8", 4)) + A.shape("M137 43H205V151H137Z", "#4A2B45", `<g transform="translate(171 98) scale(1.32)">${A.bust("#F6D0AE", "#8A4B22", "#2F5FA8")}${A.o(-4, 0, 1.3, 1.7, "#24130B")}${A.o(4, 0, 1.3, 1.7, "#24130B")}${A.line("M-3 6Q0 8.500 3 6", "#8A2F2A", 1.8)}${A.line("M-9 19Q0 27 9 19", "#FBF3DF", 3)}</g>`, undefined, 4.2)
      + A.line("M112 18H262", A.INK, 10) + A.line("M112 18H262", "#D9981C", 4) + A.o(112, 18, 7, 7, "#F5B92E", 4) + A.shape("M202 18H262V186H214C222 150 206 120 210 90C212 60 200 44 202 18Z", "#B01E3E", A.line("M220 24C218 70 230 120 226 186M238 24C236 80 244 120 240 186", "#7F1230", 5) + A.line("M210 28C210 50 216 60 217 80", "#DB5A73", 3.5)),
    // A bare, gnarled oak, split by lightning and still burning.
    oak: (A) => A.shape("M136 236C156 224 170 206 174 180L172 150L140 132L112 134L108 124L140 120L160 130L154 98L128 78L132 68L160 86L168 104L164 66L176 40L186 44L180 70L186 112L194 112L200 74L218 58L214 44L224 42L230 58L252 52L254 64L226 72L212 90L208 128L232 108L258 108L258 120L236 122L212 150L208 184C212 208 224 224 244 236L212 228L200 238L188 224L170 238L162 228Z", "#5A3822",
        A.f("M194 40H264V242H200C196 200 204 140 194 40Z", "#3E2413") + A.line("M182 160C186 184 178 208 168 222M196 180V214", "#855A36", 3.5))
      + A.line("M196 104L188 134L200 152L190 184", "#F97316", 7) + A.line("M196 104L188 134L200 152L190 184", "#FDE68A", 2.6)
      + A.p("M194 112C179 102 183 88 191 76Q194 84 199 82Q201 76 198 68C213 82 211 102 194 112Z", "#F97316", 4.5) + A.p("M194 108C187 102 190 96 195 89C202 96 201 104 194 108Z", "#FDE68A", 0),
    // Banquo, as our Banquo is dressed (curly hair, short beard, green cloak, gold brooches, mail), but ashen,
    // white-eyed, bleeding and pointing at whoever is looking.
    ghost: (A) => A.shape("M148 172V66Q148 30 197 30Q246 30 246 66V172Z", "#3B3A46", A.f("M158 70Q158 42 197 42Q236 42 236 70V172H158Z", "#24232D"))
      + A.o(197, 28, 7, 7, "#8B8798", 4) + A.o(150, 58, 6, 6, "#8B8798", 4) + A.o(244, 58, 6, 6, "#8B8798", 4)
      + A.shape("M150 192C150 156 170 140 197 138C224 140 244 156 244 192Z", "#2F5D45", A.f("M214 134H250V196H220Z", "#234734"))
      + A.p("M176 150Q197 162 218 150L222 190H172Z", "#9AA3AE", 3.8) + A.line("M180 166h34M178 176h38M180 184h34", "#6B7480", 2.4)
      + A.p("M168 146Q197 170 226 146L222 162Q197 180 172 162Z", "#3B7356", 4) + A.o(173, 156, 7, 7, "#F5B92E", 3.5) + A.o(221, 156, 7, 7, "#F5B92E", 3.5)
      + A.shape("M172 92C172 68 222 68 222 92L220 118Q216 142 197 146Q178 142 174 118Z", "#9C8A82", A.f("M210 64H226V148H206C218 124 214 92 210 64Z", "#7C6D69"))
      + A.p("M168 100C160 84 170 74 172 74C170 62 184 58 188 62C192 52 206 52 210 61C220 56 230 68 224 76C232 82 230 96 225 102C222 88 214 82 197 82C180 82 172 88 168 100Z", "#2A1D1A", 4.5)
      + A.line("M182 70h.1M196 64h.1M210 70h.1M219 82h.1M174 84h.1", "#5A453D", 5)
      + A.p("M174 112Q180 128 188 126Q197 120 206 126Q214 128 220 112Q220 142 207 148Q197 154 187 148Q174 142 174 112Z", "#2A1D1A", 4)
      + A.p("M178 98Q186 95 193 102Q188 108 182 106ZM216 98Q208 95 201 102Q206 108 212 106Z", "#F4FBFF", 3.5)
      + A.line("M176 92L193 98M218 92L201 98", A.INK, 4.5) + A.line("M197 106V116Q194 119 199 120", "#6F615C", 3)
      + A.line("M190 132Q197 129 204 132", "#B79C94", 3.2)
      + A.p("M200 74L214 78Q212 86 214 94Q214 100 211 98Q209 92 209 88Q206 99 204 97Q203 90 204 84Z", "#A3122B", 0) + A.line("M213 108V118", "#A3122B", 3)
      + A.p("M136 186H270V198H136Z", "#55545F", 4.8) + A.p("M144 198H270V250H144Z", "#3B3A46", 4.8)
      + A.shape("M240 174C226 160 206 166 194 174L192 190C208 182 224 188 240 190Z", "#6B4326", "", undefined, 4) + A.p("M194 173Q184 168 176 178L154 190Q151 196 158 196L178 189Q184 194 194 190Z", "#9C8A82", 4),
    // Sir Danvers Carew, dead in the lane: grey, mouth open, eyes rolled back, his hat knocked away.
    carew: (A) => A.p("M150 206Q200 196 266 206Q252 216 206 214Q170 218 138 212Q136 206 150 206Z", "#5E0F1F", 0)
      + A.shape("M170 204C166 180 186 166 210 168C240 168 258 184 266 204Z", "#2E3650", A.f("M166 194H270V210H166Z", "#1F2538") + A.line("M196 180Q214 172 232 182M206 170L200 204", "#4D5878", 3.5))
      + A.turned(148, 178, -22, A.o(0, 0, 26, 27, "#C3C7BC", 4.8) + A.f("M10 -22Q28 0 10 24Q24 4 10 -22Z", "#9DA396")
        + A.p("M-24 -8C-28 -30 -2 -36 16 -24C6 -24 2 -18 -6 -18Q-14 -14 -24 -8Z", "#DDE1E6", 4) + A.p("M16 -20C32 -14 32 12 20 20C24 6 22 -8 16 -20Z", "#DDE1E6", 4)
        + A.o(-10, -2, 6.5, 5.5, "#F4F4EE", 3) + A.o(9, -2, 6.5, 5.5, "#F4F4EE", 3) + A.o(-10, -6, 2.4, 2, "#3B3F45") + A.o(9, -6, 2.4, 2, "#3B3F45")
        + A.line("M-18 -14L-5 -10M17 -14L4 -10", A.INK, 3.5) + A.p("M-8 12Q0 8 8 12Q9 24 0 25Q-9 24 -8 12Z", "#2A1218", 3.2)
        + A.line("M-14 12Q-6 5 0 8Q6 5 14 12", "#DDE1E6", 4) + A.line("M-2 -26L4 -14L1 -6", "#8E1226", 3.5))
      + A.shape("M178 186C158 188 140 200 128 210L138 222C152 212 168 206 184 204Z", "#2E3650", "", undefined, 4) + A.p("M130 208Q118 204 110 214L102 222Q108 226 116 220L114 228Q122 230 126 222L138 220Z", "#C3C7BC", 4)
      + A.turned(232, 134, 64, A.shape("M-15 12L-17 -20H17L15 12Z", "#33333D", A.f("M4 -24H22V16H4Z", "#22222A") + A.line("M-17 5H17", "#7C1534", 7)) + A.p("M-26 11H26V18H-26Z", "#33333D", 4.5))
      + A.turned(72, 224, -14, A.line("M-30 0H18", A.INK, 11) + A.line("M-30 0H18", "#7A4424", 4.5) + A.p("M18 -6L26 -2L22 1L28 5L18 6Z", "#7A4424", 3)),
  },

  // The shop picture of an object: the same drawing the avatar holds, on its own.
  tile(name) {
    const A = this;
    const art = {
      daggers: () => `<g transform="rotate(30)">${A.dagger()}</g>`,
      raven: () => A.raven(),
      helmet: () => A.turned(44, 20, 0, A.SIMPLE.rifle(A)) + A.hatHtml("helmet"),
      // The telephone's stand with its earpiece hung beside it.
      phone: () => A.SIMPLE.phone(A) + A.turned(92, 180, 0, A.p("M-8 -10H8V32H-8Z", "#33333D") + A.p("M-15 -24H15L8 -8H-8Z", "#33333D") + A.p("M-17 -30H17V-22H-17Z", "#E0A93A", 4.2)),
      boat: () => A.line("M62 176L20 212M178 176L220 212", A.INK, 12) + A.line("M62 176L20 212M178 176L220 212", "#C08A55", 6)
        + A.p("M28 170Q120 188 212 170L190 214H52Z", "#7A4A26", 5) + A.line("M30 172Q120 190 210 172", "#C08A55", 5) + A.line("M46 196Q120 208 196 196", "#5A3419", 3.5),
    }[name];
    return `<svg class="av-tile" viewBox="0 0 240 240" aria-hidden="true"><g>${art ? art() : A.SIMPLE[name](A)}</g></svg>`;
  },
  // Each drawing is cropped to its own edges once it is on the page, so small and large things fill the tile alike.
  fit(root) {
    root.querySelectorAll("svg.av-tile").forEach((svg) => {
      const r = svg.firstElementChild.getBBox(), side = Math.max(r.width, r.height) * 1.14;
      if (side) svg.setAttribute("viewBox", `${r.x + r.width / 2 - side / 2} ${r.y + r.height / 2 - side / 2} ${side} ${side}`);
    });
  },

  staging(look) {
    const A = this, n = look.object, none = { back: "", mid: "", front: "", shift: 0 };
    const art = (name = n) => A.SIMPLE[name](A);
    const hand = (...a) => A.hand(look, ...a), dusk = (o) => `<rect x="-20" y="-50" width="300" height="300" fill="#0B1020" opacity="${o}"/>`;
    const act = {
      raven: () => ({ front: A.raven() }),
      // ---- Scenery ----
      stoneface: () => ({ shift: -38, back: A.p("M-20 150Q60 128 140 150T270 140V260H-20Z", "#C8A060", 0) + `<g transform="translate(36 -2)">${art()}</g>` + A.p("M96 206Q150 168 200 178T270 170V260H80Z", "#E3BF82", 0) + A.line("M112 194Q156 170 200 178T262 171", "#F6E2B4", 4) }),
      portrait: () => ({ shift: -38, back: art() }),
      oak: () => ({ shift: -38, back: dusk(0.35) + A.glow(206, 20, 90, "#FDE68A", 0.75) + art() + A.p("M232 -40L206 -10H222L198 26L238 -4H220L248 -40Z", "#FFF3A6", 4.5) }),
      ghost: () => ({ shift: -40, face: "shock", back: dusk(0.45) + A.glow(200, 86, 100, "#BAE6FD", 0.55) + art() }),
      boat: () => ({
        back: dusk(0.5) + A.o(41, 21.5, 23, 23, "#F1F5F9") + A.glow(41, 21.5, 56, "#E2E8F0", 0.4)
          + A.p("M-20 206L34 96L64 126L92 78L176 -30L208 44L226 20L270 92V206Z", "#26223A", 0) + A.line("M-14 196L34 96L64 126L92 78L176 -30L208 44L226 20L262 78M176 -30L160 26L172 52M226 20L216 48M34 96L28 122", "#9AA3BC", 3.5)
          + A.p("M-20 178H270V260H-20Z", "#1E3A5F", 0) + A.line("M-4 188H28M206 186H238M10 198H34M212 198H244", "#8FB0D0", 3),
        front: A.line("M74 196L-14 222M166 196L254 222", A.INK, 12) + A.line("M74 196L-14 222M166 196L254 222", "#C08A55", 6)
          + A.p("M-6 206Q120 222 246 206L232 250H8Z", "#7A4A26", 5) + A.line("M-4 208Q120 224 244 208", "#C08A55", 5) + A.line("M20 224Q120 234 220 224", "#5A3419", 3.5) + hand(66, 198, 18) + hand(174, 198, -18, "grip", true),
      }),
      carew: () => ({ shift: -52, face: "shock", back: dusk(0.45) + A.p("M-20 128H270V260H-20Z", "#232F2C", 0) + A.line("M-20 150H270M-20 196H270M150 150V196M204 150V196M176 196V260M232 196V260", "#3A4B46", 3.5) + A.glow(190, 130, 95, "#DDEFE3", 0.4) + `<g transform="translate(38 -26) scale(.84)">${art()}</g>` }),
      // ---- Worn ----
      helmet: () => ({ hat: "helmet", back: art("rifle") }),
      locket: () => ({ front: A.line("M90 176Q102 188 120 188Q138 188 150 176", A.INK, 8) + A.line("M90 176Q102 188 120 188Q138 188 150 176", "#F5B92E", 3) + `<g transform="translate(0 -3) translate(120 188) scale(0.84) translate(-120 -188)">${art()}</g>` }),
      camera: () => ({ mid: A.glow(120, 110, 190, "#EF4444", 0.55), front: A.line("M88 176L78 162M152 176L162 162", A.INK, 10) + A.line("M88 176L78 162M152 176L162 162", "#7A3B22", 4) + art() + hand(66, 208, 24) + hand(174, 208, -24, "grip", true) }),
      // ---- In the hands ----
      phone: () => ({ front: A.line("M202 152C206 196 150 176 128 196S94 222 66 218", A.INK, 7) + A.line("M202 152C206 196 150 176 128 196S94 222 66 218", "#8B8B95", 2.6) + art()
        + A.turned(190, 126, -50, A.p("M-8 -10H8V32H-8Z", "#33333D") + A.p("M-15 -24H15L8 -8H-8Z", "#33333D") + A.p("M-17 -30H17V-22H-17Z", "#E0A93A", 4.2)) + hand(202, 140, -10, "grip", true) }),
      paper: () => ({ front: `<g transform="translate(0 14)">${art()}</g>` + hand(62, 202, 14) + hand(180, 204, -14, "grip", true) }),
      will: () => ({ front: `<g transform="translate(0 18)">${art()}</g>` + hand(62, 210, 14) + hand(178, 210, -14, "grip", true) }),
      photo: () => ({ front: art() + hand(200, 190, -4, "grip", true) }),
      book: () => ({ front: art() + hand(196, 206, -4, "grip", true) }),
      ring: () => ({ front: A.glow(200, 134, 66, "#FFFFFF", 0.7) + hand(200, 200, 0, "open") + art() }),
      vial: () => ({ mid: A.glow(196, 130, 120, "#A855F7", 0.55), front: art() + hand(197, 180, -4, "grip", true) + [[190, 62, 5.5], [206, 48, 4.4], [194, 34, 3.4]].map(([x, y, r]) => A.o(x, y, r, r, "#D8B4FE", 3.5)).join("") }),
      candle: () => ({ mid: dusk(0.3), front: hand(200, 210, 0, "grip", true) + art() + A.glow(201, 110, 120, "#FDBA4C", 0.42) }),
      cane: () => ({ front: art() + A.line("M178 92L170 80M192 88L192 72M168 106L156 100", "#FFF8E7", 5) + hand(180, 182, -4, "grip", true) }),
      goldcrown: () => ({ mid: A.glow(200, 74, 90, "#FDE68A", 0.9), front: `<g transform="translate(-1 0) translate(200 70) scale(0.8) translate(-200 -70)">${art()}</g>` + [[152, 30], [240, 22], [236, 116]].map(([x, y]) => A.line(`M${x} ${y - 7}V${y + 7}M${x - 7} ${y}H${x + 7}`, "#FFF8E7", 4)).join("") + hand(200, 168, 0, "open") }),
      daggers: () => ({ mid: dusk(0.4) + A.glow(204, 82, 100, "#FCA5A5", 0.8), front: `<g transform="translate(212 92) rotate(12) scale(1.04)">${A.dagger()}</g>` + A.line("M190 146q10 6 20 1M193 154q7 4 14 1", "#FFE4E6", 3) + hand(200, 194, 4, "open") }),
      fire: () => ({ mid: dusk(0.35), front: hand(50, 200, 16, "open", true) + hand(190, 200, -16, "open") + `<g transform="translate(0 4) translate(120 224) scale(0.76) translate(-120 -224)">${art()}</g>` + A.glow(120, 180, 150, "#FB923C", 0.42) }),
      // ---- On the table ----
      decanter: () => ({ front: A.table() + `<g transform="translate(12 -1)">${art()}</g>` }),
      instruments: () => ({ shift: -30, mid: dusk(0.4) + A.glow(206, 70, 120, "#67E8F9", 0.6), front: A.table() + `<g transform="translate(-4 -4)">${art()}</g>` + A.line("M205 92L192 76L204 66L186 46M215 90L232 72L222 62L240 40", A.INK, 9) + A.line("M205 92L192 76L204 66L186 46M215 90L232 72L222 62L240 40", "#A5F3FC", 4) + A.glow(208, 98, 60, "#E0FBFF", 0.7) }),
    }[n];
    return act ? { ...none, ...act() } : none;
  },
});
