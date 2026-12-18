// Начална матрица 4×4: ред = носител, колона = проявление, и двете в реда Алеа, Агон, Илинкс, Мимикрия.
// Залогът е операция, а не клетка: Алеа → Илинкс е Spinner (Twister, колело с предизвикателства).
export const SECTIONS = [
  ["dice", "Dice", "dices", ["backgammon"]], ["cards", "Cards", "spade", ["solitaire", "plo"]], ["spinner", "Spinner", "circle-arrow-out-up-right"], ["board", "Board", "map-pinned", ["ludo"]],
  ["quiz", "Quiz", "lightbulb", ["trivia"]], ["logic", "Logic", "circle-dot", ["puzzles", "go", "tictactoe"]], ["target", "Target", "crosshair"], ["blocks", "Blocks", "toy-brick"],
  ["party", "Party", "balloon"], ["sport", "Sport", "volleyball"], ["racing", "Racing", "rocket", ["racer"]], ["arcade", "Arcade", "joystick"],
  ["roles", "Roles", "drama"], ["pieces", "Pieces", "chess-king", ["chess", "chesspuzzles"]], ["music", "Music", "music"], ["adventure", "Adventure", "rectangle-horizontal-play"],
].map(s => s && { id: s[0], name: s[1], icon: s[2], games: s[3] || [] })

// Секции с нова игра или промоция: точка в акцентния цвят на плочката.
export const FRESH = ["board", "quiz", "logic", "racing", "pieces"]
