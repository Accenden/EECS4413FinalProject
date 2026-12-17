import { useState } from 'react'

// Public assets use root-relative URLs and their actual case-sensitive filenames.
// Browsers decode PNG, JPG/JPEG, AVIF and WebP without extension-based filtering.
const flavourPhotos: Record<string, { filename: string; alt: string }> = {
  Berry: { filename: 'berry.webp', alt: 'A selection of mixed berries' },
  'Blue Raspberry': {
    filename: 'blue-raspberry.jpg',
    alt: 'Raspberries and blueberries',
  },
  Citrus: { filename: 'citrus.png', alt: 'A selection of citrus fruit' },
  'Fruit Punch': {
    filename: 'fruit-punch.png',
    alt: 'A glass of red fruit punch with ice',
  },
  'Kiwi Guava': {
    filename: 'kiwi-guava.png',
    alt: 'Whole guavas and a halved pink guava',
  },
  Lemonade: {
    filename: 'lemonade.png',
    alt: 'A glass of lemonade with a lemon slice',
  },
  Mango: { filename: 'mango.png', alt: 'Mango fruit and slices' },
  Orange: { filename: 'orange.png', alt: 'Orange fruit' },
  'Orange Cream': {
    filename: 'orange-cream.webp',
    alt: 'An orange and cream ice pop',
  },
  Original: { filename: 'original.png', alt: 'A silver energy drink can' },
  'Silver Ice': {
    filename: 'silver-ice-transparent.png',
    alt: 'A cluster of clear ice cubes with water droplets',
  },
  Tropical: { filename: 'tropical.png', alt: 'A pineapple with a cut slice' },
  Watermelon: {
    filename: 'watermelon.png',
    alt: 'A whole watermelon and two watermelon slices',
  },
}

export function FlavourIcon({ flavour }: { flavour: string }) {
  const [failedPhoto, setFailedPhoto] = useState<string | null>(null)
  const photo = flavourPhotos[flavour]
  if (!photo || failedPhoto === photo.filename)
    return (
      <span
        className="flavour-icon"
        role="img"
        aria-label={`${flavour} image unavailable`}
      >
        Image unavailable
      </span>
    )
  return (
    <img
      className="flavour-icon"
      src={`/images/flavours/${encodeURIComponent(photo.filename)}`}
      alt={photo.alt}
      width={60}
      height={60}
      onError={() => setFailedPhoto(photo.filename)}
    />
  )
}
