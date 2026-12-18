// Начална матрица 4×4: ред = носител, колона = проявление, и двете в реда Алеа, Агон, Илинкс, Мимикрия.
// Залогът е операция, а не клетка: Алеа → Илинкс е Spinner (Twister, колело с предизвикателства).
export const SECTIONS = [
  ["dice", "Dice", "dices", ["backgammon"]], ["cards", "Cards", "spade", ["solitaire"]], ["spinner", "Spinner", "loader-pinwheel"], ["tiles", "Tiles", "grid-3x3"],
  ["quiz", "Quiz", "brain"], ["stones", "Stones", "circle-dot", ["go"]], ["aim", "Aim", "target"], ["blocks", "Blocks", "toy-brick"],
  ["balance", "Balance", "scale"], ["ball", "Ball", "volleyball"], ["racing", "Racing", "car"], ["arcade", "Arcade", "joystick"],
  ["pen-paper", "Pen & paper", "pencil"], ["pieces", "Pieces", "chess-knight", ["chess"]], ["music", "Music", "music"], ["adventure", "Adventure", "map"],
].map(s => s && { id: s[0], name: s[1], icon: s[2], games: s[3] || [] })
