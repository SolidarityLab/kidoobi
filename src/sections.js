// Начална матрица 4×4: ред = носител, колона = проявление (Агон, Алеа, Мимикрия, Илинкс).
export const SECTIONS = [
  ["stones", "Stones", "circle-dot", ["go"]], ["quiz", "Quiz", "brain"], ["blocks", "Blocks", "toy-brick"], ["aim", "Aim", "target"],
  ["cards", "Cards", "spade", ["solitaire"]], ["dice", "Dice", "dices", ["backgammon"]], ["tiles", "Tiles", "grid-3x3"], null,
  ["pieces", "Pieces", "chess-knight", ["chess"]], ["pen-paper", "Pen & paper", "pencil"], ["adventure", "Adventure", "map"], ["music", "Music", "music"],
  ["ball", "Ball", "volleyball"], ["balance", "Balance", "scale"], ["arcade", "Arcade", "joystick"], ["racing", "Racing", "car"],
].map(s => s && { id: s[0], name: s[1], icon: s[2], games: s[3] || [] })
