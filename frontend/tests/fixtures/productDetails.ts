import type { Product } from '../../src/types'

// All values are per can.
type Details = Pick<
  Product,
  | 'sizeMl'
  | 'caffeineMg'
  | 'sugarG'
  | 'calories'
  | 'sodiumMg'
  | 'nutritionMarket'
  | 'sugarCategory'
  | 'description'
>
export const productDetails: Record<string, Details> = {
  'demo-1': {
    sizeMl: 473,
    caffeineMg: 151,
    sugarG: 55,
    calories: 230,
    sodiumMg: 70,
    nutritionMarket: 'Canada',
    sugarCategory: 'regular',
    description:
      'Mango Loco combines mango with a blend of tropical fruit juices. This carbonated Monster drink has a sweet, juice-forward flavour.',
  },
  'demo-2': {
    sizeMl: 473,
    caffeineMg: 137,
    sugarG: 0,
    calories: 10,
    sodiumMg: 370,
    nutritionMarket: 'Canada',
    sugarCategory: 'sugar-free',
    description:
      'Ultra White is a carbonated, sugar-free Monster with a light citrus flavour. It has a milder sweetness than the original drink.',
  },
  'demo-3': {
    sizeMl: 473,
    caffeineMg: 145,
    sugarG: 0,
    calories: 10,
    sodiumMg: 190,
    nutritionMarket: 'Canada',
    sugarCategory: 'sugar-free',
    description:
      'Ultra Watermelon pairs watermelon flavour with the fizz of the Monster Ultra range. It is a sugar-free drink with a fruity, sweet finish.',
  },
  'demo-monster-original': {
    sizeMl: 473,
    caffeineMg: 166,
    sugarG: 54,
    calories: 210,
    sodiumMg: 370,
    nutritionMarket: 'Canada',
    sugarCategory: 'regular',
    description:
      'Monster Original is a carbonated energy drink with a sweet, tangy flavour. This is the classic green-logo version of the Monster range.',
  },
  'demo-5': {
    sizeMl: 250,
    caffeineMg: 80,
    sugarG: 27,
    calories: 110,
    sodiumMg: 105,
    nutritionMarket: 'Canada',
    sugarCategory: 'regular',
    description:
      'Red Bull Original has the familiar sweet-tart flavour of the classic drink. It is lightly carbonated and comes in a slim can.',
  },
  'demo-6': {
    sizeMl: 250,
    caffeineMg: 80,
    sugarG: 0,
    calories: 10,
    sodiumMg: 105,
    nutritionMarket: 'Canada',
    sugarCategory: 'sugar-free',
    description:
      'Red Bull Sugarfree offers the original-style Red Bull flavour without sugar. This lightly carbonated version is sweetened with aspartame and acesulfame potassium.',
  },
  'demo-7': {
    sizeMl: 250,
    caffeineMg: 80,
    sugarG: 28,
    calories: 120,
    sodiumMg: 140,
    nutritionMarket: 'Canada',
    sugarCategory: 'regular',
    description:
      'Red Bull Tropical is the Yellow Edition, with a blend of tropical fruit flavours. It combines a sweet fruit taste with light carbonation.',
  },
  'demo-8': {
    sizeMl: 250,
    caffeineMg: 80,
    sugarG: 27,
    calories: 110,
    sodiumMg: 90,
    nutritionMarket: 'Canada',
    sugarCategory: 'regular',
    description:
      'Red Bull Watermelon is the watermelon-flavoured Red Edition. This lightly carbonated drink has a sweet melon taste and a tart finish.',
  },
  'demo-9': {
    sizeMl: 355,
    caffeineMg: 140,
    sugarG: 0,
    calories: 10,
    sodiumMg: 5,
    nutritionMarket: 'Canada',
    sugarCategory: 'sugar-free',
    description:
      'Celsius Sparkling Orange is a fizzy, sugar-free drink with a citrus flavour. Sweet orange is the main note in this slim-can variety.',
  },
  'demo-10': {
    sizeMl: 355,
    caffeineMg: 200,
    sugarG: 0,
    calories: 10,
    sodiumMg: 5,
    nutritionMarket: 'U.S.',
    sugarCategory: 'sugar-free',
    description:
      'Celsius Sparkling Wild Berry combines mixed berry flavours with carbonation. This sugar-free variety has a sweet berry taste with a tart edge.',
  },
  'demo-11': {
    sizeMl: 355,
    caffeineMg: 200,
    sugarG: 0,
    calories: 10,
    sodiumMg: 10,
    nutritionMarket: 'U.S.',
    sugarCategory: 'sugar-free',
    description:
      'Celsius Sparkling Watermelon is a carbonated drink with a sweet watermelon flavour. It is the sugar-free watermelon variety, distinct from Watermelon Lemonade.',
  },
  'demo-celsius-kiwi-guava': {
    sizeMl: 355,
    caffeineMg: null,
    sugarG: 0,
    calories: 10,
    sodiumMg: 5,
    nutritionMarket: 'Canada',
    sugarCategory: 'sugar-free',
    description:
      'Celsius Sparkling Kiwi Guava combines tangy kiwi with sweet guava flavour. The sugar-free drink has a tropical taste and a sparkling finish.',
  },
  'demo-13': {
    sizeMl: 473,
    caffeineMg: 160,
    sugarG: 61,
    calories: 260,
    sodiumMg: 80,
    nutritionMarket: 'Canada',
    sugarCategory: 'regular',
    description:
      'Rockstar Original is a carbonated drink with the classic sweet, tangy Rockstar flavour. It comes in the black can with the gold star.',
  },
  'demo-rockstar-fruit-punch': {
    sizeMl: 473,
    caffeineMg: 160,
    sugarG: 62,
    calories: 260,
    sodiumMg: 105,
    nutritionMarket: 'Canada',
    sugarCategory: 'regular',
    description:
      'Rockstar Punched Fruit Punch is a carbonated drink with a sweet mixed-fruit flavour. Fruit juice concentrates add to its punch-style taste.',
  },
  'demo-rockstar-lemonade': {
    sizeMl: 473,
    caffeineMg: null,
    sugarG: 1,
    calories: 25,
    sodiumMg: 80,
    nutritionMarket: 'Canada',
    sugarCategory: 'regular',
    description:
      'Rockstar Recovery Lemonade is a non-carbonated drink made with lemon juice concentrate. It has a lemonade flavour and contains a small amount of sugar.',
  },
  'demo-16': {
    sizeMl: 473,
    caffeineMg: 160,
    sugarG: 0,
    calories: 25,
    sodiumMg: 260,
    nutritionMarket: 'Canada',
    sugarCategory: 'sugar-free',
    description:
      'Rockstar Pure Zero Silver Ice is a sugar-free, carbonated drink with a citrus flavour. Its tart grapefruit-style notes distinguish it from the original Rockstar.',
  },
  'demo-ghost-orange-cream': {
    sizeMl: 473,
    caffeineMg: 180,
    sugarG: 0,
    calories: 5,
    sodiumMg: 50,
    nutritionMarket: 'Canada',
    sugarCategory: 'sugar-free',
    description:
      'Ghost Orange Cream combines orange flavour with a creamy vanilla note. This sugar-free carbonated drink is inspired by an orange-and-cream frozen treat.',
  },
  'demo-ghost-tropical-mango': {
    sizeMl: 473,
    caffeineMg: 200,
    sugarG: 0,
    calories: 5,
    sodiumMg: 30,
    nutritionMarket: 'U.S.',
    sugarCategory: 'sugar-free',
    description:
      'Ghost Tropical Mango is a carbonated, sugar-free drink with a sweet mango flavour. The mango flavour has a sweet, tropical finish.',
  },
  'demo-ghost-blue-raspberry': {
    sizeMl: 473,
    caffeineMg: 200,
    sugarG: 0,
    calories: 5,
    sodiumMg: 35,
    nutritionMarket: 'U.S.',
    sugarCategory: 'sugar-free',
    description:
      'Ghost Sour Patch Kids Blue Raspberry brings the candy’s sour-then-sweet blue raspberry flavour to a fizzy drink. This licensed collaboration contains no sugar.',
  },
  'demo-ghost-sour-watermelon': {
    sizeMl: 473,
    caffeineMg: 180,
    sugarG: 0,
    calories: 5,
    sodiumMg: 50,
    nutritionMarket: 'Canada',
    sugarCategory: 'sugar-free',
    description:
      'Ghost Warheads Sour Watermelon is a carbonated drink with a sharp, sour watermelon taste. This sugar-free collaboration follows the flavour of Warheads candy.',
  },
}
