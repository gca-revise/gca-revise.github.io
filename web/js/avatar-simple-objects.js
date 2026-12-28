// Simple drawn objects for the avatars (used with avatar-polish.js): the same thick outline and flat colours as the students.
// Each is drawn straight onto the avatar's 240 by 240 grid, in the same places and with the same reactions as avatar-objects.js.
// The detailed Gemini pictures of the same objects stay on the dressing room's shelf.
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
    decanter: (A) => A.shape("M150 146H170V160C170 168 194 174 194 190V206Q194 214 186 214H134Q126 214 126 206V190C126 174 150 168 150 160Z", "#DCEBF5",
        A.f("M120 186H200V220H120Z", "#A3153F") + A.f("M176 186H200V220H176Z", "#7B0F33") + A.line("M121 186H199", "#D9446B", 4) + A.line("M136 182V200", "#FFFFFF", 5, 0.75))
      + A.p("M144 142H176V150H144Z", "#F8FCFF", 4.5) + A.p("M160 116L173 129L160 142L147 129Z", "#F8FCFF", 4.5) + A.line("M160 121L153 129", "#A9C6DA", 3)
      + A.shape("M206 174H232C232 190 227 195 219 195C211 195 206 190 206 174Z", "#EEF6FB", A.f("M200 182H238V200H200Z", "#A3153F"), undefined, 4) + A.line("M219 196V211M210 213H228", A.INK, 5),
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
    // An early telephone: the stand here, and the earpiece in the hand.
    phone: (A) => A.p("M14 216Q14 204 40 204Q66 204 66 216V226H14Z", "#33333D", 4.8) + A.p("M34 154H46V206H34Z", "#E0A93A", 4.5) + A.p("M30 160Q26 146 36 142L62 130Q70 148 62 166L40 164Z", "#33333D", 4.8) + A.o(63, 148, 6, 17, "#E0A93A", 4.5) + A.o(63, 148, 2, 8, "#33333D") + A.line("M24 213Q30 209 40 209", "#71717A", 3.2),
    rifle: (A) => A.turned(194, 116, 24, A.shape("M-5 -64L0 -106L5 -64Z", "#E2E8F0", A.f("M1 -110H8V-60H1Z", "#A3B1C4")) + A.p("M-9 -66H9V-58H-9Z", "#64748B", 4.2) + A.p("M-4 -58H4V-30H-4Z", "#64748B", 4.2) + A.shape("M-9 -34H9L12 130H-12Z", "#8A5128", A.f("M2 -40H16V130H2Z", "#653816")) + A.line("M-9 -12H9", A.INK, 5)),
    stoneface: (A) => A.shape("M112 170C100 128 100 84 118 60C130 44 154 38 172 44L186 66L178 82L194 98L184 118C190 146 184 164 176 182Z", "#D9B27A", A.f("M104 60H124V190H104Z", "#C0965C") + A.line("M104 84H122M102 104H120M102 124H120M104 144H122", "#A67C45", 3.2) + A.line("M136 62Q150 54 166 58", "#F2D6A4", 5))
      + A.line("M126 88L146 96M160 97L176 90", A.INK, 6) + A.line("M130 103Q138 109 146 104M160 105Q166 109 173 104", A.INK, 4) + A.line("M152 100L148 126Q155 131 160 126", "#A67C45", 4) + A.line("M134 148Q142 140 152 142Q162 138 170 147", A.INK, 5) + A.line("M186 66L178 82L194 98L184 118", A.INK, 5)
      + A.p("M206 178L212 150L230 142L240 160L236 180Z", "#C99F64", 4.5) + A.line("M214 160L226 154", "#F2D6A4", 3.5),
    portrait: (A) => A.shape("M122 28H220V166H122Z", "#F5B92E", A.f("M122 150H220V166H122ZM204 28H220V166H204Z", "#D08F1A") + A.line("M130 60V36H160", "#FFE9A8", 4)) + A.shape("M137 43H205V151H137Z", "#4A2B45", `<g transform="translate(171 98) scale(1.32)">${A.bust("#F6D0AE", "#8A4B22", "#2F5FA8")}${A.o(-4, 0, 1.3, 1.7, "#24130B")}${A.o(4, 0, 1.3, 1.7, "#24130B")}${A.line("M-3 6Q0 8.500 3 6", "#8A2F2A", 1.8)}${A.line("M-9 19Q0 27 9 19", "#FBF3DF", 3)}</g>`, undefined, 4.2)
      + A.line("M112 18H262", A.INK, 10) + A.line("M112 18H262", "#D9981C", 4) + A.o(112, 18, 7, 7, "#F5B92E", 4) + A.shape("M202 18H262V186H214C222 150 206 120 210 90C212 60 200 44 202 18Z", "#B01E3E", A.line("M220 24C218 70 230 120 226 186M238 24C236 80 244 120 240 186", "#7F1230", 5) + A.line("M210 28C210 50 216 60 217 80", "#DB5A73", 3.5)),
    oak: (A) => A.shape("M146 234C162 214 168 180 164 150L142 112L170 128L172 88L190 112L198 60L210 108L232 78L226 128L252 110L230 154C228 184 236 214 252 234Z", "#5A3822", A.f("M208 50H260V240H212C204 200 214 160 208 120Z", "#3E2413") + A.line("M178 150C180 180 174 204 168 222M190 176V206", "#855A36", 3.5))
      + A.line("M199 70L192 112L204 134L194 164", "#F97316", 7) + A.line("M199 70L192 112L204 134L194 164", "#FDE68A", 2.6) + A.p("M199 70C184 60 188 46 196 34Q199 42 204 40Q206 34 203 26C218 40 216 60 199 70Z", "#F97316", 4.5) + A.p("M199 66C192 60 195 54 200 47C207 54 206 62 199 66Z", "#FDE68A", 0),
    ghost: (A) => A.shape("M148 172V56Q148 42 162 42H234Q248 42 248 56V172Z", "#5B3522", A.f("M160 54H236V172H160Z", "#7E1F38")) + A.o(150, 38, 7, 7, "#E0A93A", 4) + A.o(246, 38, 7, 7, "#E0A93A", 4)
      + A.shape("M154 190C152 150 166 136 180 132C172 122 170 80 198 78C226 80 224 122 216 132C230 136 244 150 242 190Z", "#E3F1F6", A.f("M212 70H250V194H206C216 160 210 140 214 124Z", "#B5D0DC") + A.line("M178 158V186M218 160V186", "#8FB3C2", 3.5))
      + A.p("M181 118Q198 128 215 118C216 134 208 146 198 148C188 146 180 134 181 118Z", "#8FA9B8", 4) + A.line("M191 128Q198 123 205 128", A.INK, 3.8)
      + A.p("M176 104C170 74 184 66 198 66C212 66 226 74 220 104C216 96 214 90 208 86Q198 92 188 86C182 90 180 96 176 104Z", "#8FA9B8", 4.5) + A.line("M182 99L192 102M204 102L214 99", A.INK, 4) + A.o(188, 109, 4, 5, A.INK) + A.o(208, 109, 4, 5, A.INK)
      + A.line("M203 90L208 99M209 88L216 98", "#C8203F", 3.5)
      + A.p("M136 186H270V198H136Z", "#8A5128", 4.8) + A.p("M144 198H270V250H144Z", "#5B3522", 4.8) + A.p("M222 166H242Q242 178 234 180V186H230V180Q222 178 222 166Z", "#F5B92E", 3.8),
    // Sir Danvers Carew, lying in the lane, with his hat and his letter beside him.
    carew: (A) => A.shape("M150 204C150 176 168 164 190 166C214 166 232 176 240 204Z", "#3B4663", A.f("M150 194H250V210H150Z", "#29314A") + A.line("M174 178Q190 170 206 176", "#64729A", 3.5) + A.line("M212 172Q214 190 208 206", A.INK, 3.5)) + A.shape("M138 204C130 186 142 174 156 176C170 178 172 194 164 204Z", "#EEF1F5", A.f("M152 170H176V208H156Z", "#C6CFDB"))
      + A.turned(214, 142, 24, A.shape("M-15 12L-17 -20H17L15 12Z", "#33333D", A.f("M4 -24H22V16H4Z", "#22222A") + A.line("M-17 5H17", "#A21C46", 7)) + A.p("M-26 11H26V18H-26Z", "#33333D", 4.5)) + A.turned(128, 214, -10, A.p("M-15 -9H15V9H-15Z", "#FBF3DC", 4) + A.line("M-14 -8L0 3L14 -8", A.INK, 3) + A.o(0, 4, 3.2, 3.2, "#CF2340")),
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
      carew: () => ({ shift: -40, face: "shock", back: dusk(0.35) + A.p("M-20 184H270V260H-20Z", "#232F2C", 0) + A.line("M-20 206H270M150 206V228M200 206V228M20 184V206M60 206V228M-20 228H270M226 228V244", "#3A4B46", 3.5) + A.glow(196, 160, 80, "#DDEFE3", 0.35) + `<g transform="translate(0 -6)">${art()}</g>` }),
      // ---- Worn ----
      helmet: () => ({ hat: "helmet", back: art("rifle") }),
      locket: () => ({ front: A.line("M90 176Q102 188 120 188Q138 188 150 176", A.INK, 8) + A.line("M90 176Q102 188 120 188Q138 188 150 176", "#F5B92E", 3) + `<g transform="translate(0 -3) translate(120 188) scale(0.84) translate(-120 -188)">${art()}</g>` }),
      camera: () => ({ mid: A.glow(120, 110, 190, "#EF4444", 0.55), front: A.line("M88 176L78 162M152 176L162 162", A.INK, 10) + A.line("M88 176L78 162M152 176L162 162", "#7A3B22", 4) + art() + hand(66, 208, 24) + hand(174, 208, -24, "grip", true) }),
      // ---- In the hands ----
      phone: () => ({ front: A.line("M202 152C206 190 150 176 128 190S84 222 62 216", A.INK, 7) + A.line("M202 152C206 190 150 176 128 190S84 222 62 216", "#8B8B95", 2.6) + art()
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
