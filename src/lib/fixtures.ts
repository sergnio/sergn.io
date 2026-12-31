import type {
  Coffee,
  ContentDocument,
  Location,
  NaBeer,
  Post,
  ReubenReview,
  SyrupReview,
  WingReview,
} from './content-types'

// 20 px blurred stand-ins, the shape Sanity stores as `asset.metadata.lqip`.
const fixtureLqip: Record<string, string> = {
  'photo-1414235077428-338989a2e8c0':
    'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/2wBDARUXFx4aHjshITt8U0ZTfHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHz/wAARCAAPABQDASIAAhEBAxEB/8QAFwABAQEBAAAAAAAAAAAAAAAABAACA//EACIQAAICAgEEAwEAAAAAAAAAAAECAxEABBIFITFREyJhYv/EABUBAQEAAAAAAAAAAAAAAAAAAAIB/8QAFxEBAQEBAAAAAAAAAAAAAAAAAAERIf/aAAwDAQACEQMRAD8AZJHFPHIS4cuKWNe4A7X2rMiJEp1QSsAL5KbAr1V3hOl6SyyyPpbOyXQ8PkZh5v1WcV3JI+pIjTqpkfg7xxAMQP2sNKBbkOsNhgHcfyiMQPzxliN3pMD7LONyQ8/sS62csnCx/9k=',
  'photo-1442512595331-e89e73853f31':
    'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/2wBDARUXFx4aHjshITt8U0ZTfHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHz/wAARCAAPABQDASIAAhEBAxEB/8QAGAAAAwEBAAAAAAAAAAAAAAAAAAMEBQb/xAAgEAACAQQDAQEBAAAAAAAAAAABAgMABBESBSExE1FS/8QAFQEBAQAAAAAAAAAAAAAAAAAAAAH/xAAWEQEBAQAAAAAAAAAAAAAAAAAAITH/2gAMAwEAAhEDEQA/AI+MltRy9s8drEikFCquGAJ8bJp78TdxCX5GIic5BYgjXPhrnoGKyAxMY5EGdva2I75VSR2aQS5Bd9iM9fgomoeULwclPHHpqrADVRjwUUm7k+9y8v8ARz11RSFf/9k=',
  'photo-1495474472287-4d71bcdd2085':
    'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/2wBDARUXFx4aHjshITt8U0ZTfHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHz/wAARCAAPABQDASIAAhEBAxEB/8QAFwAAAwEAAAAAAAAAAAAAAAAAAAIEA//EACEQAAICAgIBBQAAAAAAAAAAAAECAwQAERIxBRQhQVFh/8QAFgEBAQEAAAAAAAAAAAAAAAAAAwAB/8QAGBEBAAMBAAAAAAAAAAAAAAAAAAERQRP/2gAMAwEAAhEDEQA/AJK08NoJYZVVovdi3QIx/JU47yxWK8vNgNtJx2MhitI9EwmGOKN27Xe1P3+5tHeSpU9NDMNMO+J7w9Jh2sNEeAUMB8jDIzK4JCyjQOujhlbecv/Z',
  'photo-1510812431401-41d2bd2722f3':
    'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/2wBDARUXFx4aHjshITt8U0ZTfHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHz/wAARCAAPABQDASIAAhEBAxEB/8QAGAAAAwEBAAAAAAAAAAAAAAAAAAIDBAX/xAAjEAACAQMDBAMAAAAAAAAAAAABAgMABBEFEjETISKBFEJR/8QAFgEBAQEAAAAAAAAAAAAAAAAAAgAB/8QAGREAAgMBAAAAAAAAAAAAAAAAAAIBERIh/9oADAMBAAIRAxEAPwC9xE9yX39NAxyV5YGo7J4zCgHUIYkngEY4I/KaTTryZWnEiW/fyRFGT7rVGDZWvCeQ271BJx7o1Y+QMNYuowFf40TD67qK5MkKSOTIXLDtnNFbli0p/9k=',
  'photo-1527477396000-e27163b481c2':
    'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/2wBDARUXFx4aHjshITt8U0ZTfHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHz/wAARCAAPABQDASIAAhEBAxEB/8QAFwABAQEBAAAAAAAAAAAAAAAAAgAEBf/EACUQAAECBQMEAwAAAAAAAAAAAAECEQADBBIhBRMxFDNBkUJxcv/EABYBAQEBAAAAAAAAAAAAAAAAAAIBA//EABYRAQEBAAAAAAAAAAAAAAAAAAABIf/aAAwDAQACEQMRAD8A50pJmyTNJKky1ME/E5wPuNExa0VNOB2iWtYsD6hDUzp+kKpOnEzdusW4GFcuICQncp1thKmLcce4LWXKVci6e+RgeYodaRvj8iKKL//Z',
  'photo-1550507992-eb63ffee0847':
    'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/2wBDARUXFx4aHjshITt8U0ZTfHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHz/wAARCAAPABQDASIAAhEBAxEB/8QAFwAAAwEAAAAAAAAAAAAAAAAAAAQFAv/EACMQAAIBBAEDBQAAAAAAAAAAAAECAwAEERIFEyExQVFhcYH/xAAVAQEBAAAAAAAAAAAAAAAAAAACA//EABoRAAICAwAAAAAAAAAAAAAAAAABESESQVH/2gAMAwEAAhEDEQA/AEOLsbaS1QXkWGOSSBliK3ccHB0i0U6R+qnB7irCxX9uzbxRn5DDtSE8UexMi3H0HUgfvmoJubLaIknGujYW4gce+1FPSSpG5VI9lHgtjNFLJ8DR/9k=',
  'photo-1587049352846-4a222e784d38':
    'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/2wBDARUXFx4aHjshITt8U0ZTfHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHz/wAARCAAPABQDASIAAhEBAxEB/8QAFwAAAwEAAAAAAAAAAAAAAAAAAAQFA//EACMQAAIBAwMEAwAAAAAAAAAAAAECAAMEEQUSIRQxUZEiQVL/xAAUAQEAAAAAAAAAAAAAAAAAAAAC/8QAGREBAQEAAwAAAAAAAAAAAAAAAQACERIx/9oADAMBAAIRAxEAPwCtdXTUEXAAZ22ru4GfMysrypcghgGIPBUH3iO6rp/W0UVcAo2e5GfMnW+nXlFzSoEIDwW3fUCozxjs+8TuKn5PqEpqgRFVvkQO8Io3/9k=',
  'photo-1589985270826-4b7bb135bc9d':
    'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/2wBDARUXFx4aHjshITt8U0ZTfHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHz/wAARCAAPABQDASIAAhEBAxEB/8QAFgABAQEAAAAAAAAAAAAAAAAAAwQA/8QAJBAAAgEEAQMFAQAAAAAAAAAAAQIEAAMRIRITFFExMjNxkaH/xAAVAQEBAAAAAAAAAAAAAAAAAAACAf/EABYRAQEBAAAAAAAAAAAAAAAAAAABEf/aAAwDAQACEQMRAD8AgjiTJDCN1UwRsIdjx9Vf2SMiji1l+QBIXjgZ9DvYo4Eh1uactcznwKeVK9z3GwTsgEnP8obSyIrcK2oYdzIt7OlTI/a1MOu/x4wNVqSP/9k=',
  'photo-1600271886742-f049cd451bba':
    'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDABQODxIPDRQSEBIXFRQYHjIhHhwcHj0sLiQySUBMS0dARkVQWnNiUFVtVkVGZIhlbXd7gYKBTmCNl4x9lnN+gXz/2wBDARUXFx4aHjshITt8U0ZTfHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHx8fHz/wAARCAAPABQDASIAAhEBAxEB/8QAFwAAAwEAAAAAAAAAAAAAAAAAAAQFAv/EACQQAAIBAwMDBQAAAAAAAAAAAAECAwAEEQUSIQYiMUFhgZLB/8QAFAEBAAAAAAAAAAAAAAAAAAAABP/EABoRAQEAAgMAAAAAAAAAAAAAAAEAAgMRI0H/2gAMAwEAAhEDEQA/AEtCvhE5tmiJDvvDAjg4prWQlpbRNEu4vKxIOByQan2drPb6gizRKrKee7J8H3xT3UL4trYYyS/5Qs+TeB7JDqWg4zzsP2orZmj9VcfIopke/9k=',
}

const fixtureImage = (id: string, alt: string) => ({
  alt,
  asset: {
    _id: id,
    url: `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=82`,
    metadata: {
      dimensions: { width: 1200, height: 900, aspectRatio: 1.333 },
      lqip: fixtureLqip[id],
    },
  },
})

const block = (key: string, text: string) => [
  {
    _key: key,
    _type: 'block' as const,
    children: [{ _key: `${key}-span`, _type: 'span' as const, text }],
    style: 'normal',
  },
]

const paragraph = (text: string) => block('paragraph', text)

/**
 * Ranked collections are stored in rank order, best first, exactly as the
 * Studio's orderable list hands them over. The ranks are spaced so a fixture
 * can be slotted between two others without renumbering the rest, which is
 * the same property LexoRank gives the real dataset.
 */
export const fixtureCoffee: Coffee[] = [
  {
    _id: 'coffee-perky',
    _type: 'coffee',
    _createdAt: '2025-01-10T12:00:00.000Z',
    _updatedAt: '2025-01-10T12:00:00.000Z',
    title: 'Colombia Perky',
    slug: 'colombia-perky',
    publishedAt: '2025-01-10T12:00:00.000Z',
    orderRank: '0|100000:',
    roaster: 'Avo Coffee Roasters',
    origin: 'Colombia',
    roastLevel: 'Medium',
    process: 'Washed',
    boughtFrom: 'Avo Coffee Roasters',
    purchaseUrl: 'https://avocoffeeroasters.example.com',
    price: { amountCents: 1543, currency: 'USD' },
    bagSize: { amount: 250, unit: 'g' },
    grade: 'S',
    heroImage: {
      ...fixtureImage(
        'photo-1495474472287-4d71bcdd2085',
        'A cup of dark coffee beside a coffee brewer',
      ),
      caption: 'Brewed fresh at the counter.',
    },
    purchasedAt: '2025-01-08',
    roastDate: '2025-01-05',
    tastingNotes: ['Caramel', 'Citrus', 'Balanced'],
    notes: paragraph('A reliable coffee with a sweet, rounded cup.'),
    brewRecipes: [
      {
        _key: 'cappuccino',
        method: 'Espresso',
        drink: 'Cappuccino',
        milk: 'whole',
        milkGrams: 120,
        additions: ['5g maple syrup'],
        grinder: { name: 'Niche', system: 'niche-setting', setting: 12 },
        doseGrams: 18,
        yieldGrams: 36,
        brewTimeSeconds: 28,
      },
      {
        _key: 'moka',
        method: 'Moka Pot',
        label: 'Morning moka pot',
        grinder: {
          name: 'Manual grinder',
          system: 'manual-number-rotations',
          number: 4,
          rotations: 1,
        },
        doseGrams: 18,
        waterGrams: 250,
        ratio: '1:14',
        steps: ['Fill the base with hot water', 'Add grounds, tamp lightly'],
      },
      {
        _key: 'filter',
        method: 'Filter',
        grinder: {
          name: 'Manual grinder',
          system: 'manual-number-rotations',
          number: 2,
          rotations: 1,
        },
      },
    ],
  },
  {
    _id: 'coffee-sumatra',
    _type: 'coffee',
    _createdAt: '2025-01-24T12:00:00.000Z',
    _updatedAt: '2025-01-24T12:00:00.000Z',
    title: 'Sumatra Long Night',
    slug: 'sumatra-long-night',
    publishedAt: '2025-01-24T12:00:00.000Z',
    orderRank: '0|200000:',
    roaster: 'Ninth Street Roasting',
    origin: 'Indonesia',
    boughtFrom: 'Ninth Street Roasting',
    bagSize: { amount: 340, unit: 'g' },
    grade: 'A',
    heroImage: fixtureImage(
      'photo-1442512595331-e89e73853f31',
      'Coffee poured slowly through a ceramic dripper',
    ),
    tastingNotes: ['Cedar', 'Cocoa'],
    notes: paragraph('Heavy bodied and low acid, best after dinner.'),
    brewRecipes: [
      {
        _key: 'press',
        method: 'French Press',
        drink: 'Straight',
        grinder: {
          name: 'Manual grinder',
          system: 'manual-number-rotations',
          number: 8,
          rotations: 2,
        },
        doseGrams: 30,
        waterGrams: 450,
        brewTimeSeconds: 240,
      },
    ],
  },
  {
    _id: 'coffee-ethiopia',
    _type: 'coffee',
    _createdAt: '2025-02-02T12:00:00.000Z',
    _updatedAt: '2025-02-02T12:00:00.000Z',
    title: 'Ethiopia Direct Trade',
    slug: 'ethiopia-direct-trade',
    publishedAt: '2025-02-02T12:00:00.000Z',
    orderRank: '0|300000:',
    origin: 'Ethiopia',
    boughtFrom: 'Farmer direct import',
    bagSize: { amount: 340, unit: 'g' },
    notes: paragraph('A bright, unnamed-roaster bag picked up on a trip.'),
    brewRecipes: [
      {
        _key: 'pourover',
        method: 'Pour Over',
        grinder: {
          name: 'Manual grinder',
          system: 'manual-number-rotations',
          number: 6,
          rotations: 1,
        },
      },
    ],
  },
  {
    _id: 'coffee-grocery-blend',
    recommendationStatus: 'notRecommended',
    _type: 'coffee',
    _createdAt: '2025-02-18T12:00:00.000Z',
    _updatedAt: '2025-02-18T12:00:00.000Z',
    title: 'Grocery Store House Blend',
    slug: 'grocery-store-house-blend',
    publishedAt: '2025-02-18T12:00:00.000Z',
    roaster: 'Store Brand',
    boughtFrom: 'The supermarket down the street',
    bagSize: { amount: 12, unit: 'oz' },
    grade: 'D',
    price: { amountCents: 699, currency: 'USD' },
    notes: paragraph('Flat and papery, but it was there at 6am.'),
    brewRecipes: [
      {
        _key: 'drip',
        method: 'Filter',
        grinder: {
          name: 'Pre-ground',
          system: 'other',
        },
      },
    ],
  },
]

const fixtureLocation = (
  slug: string,
  place: Omit<Location, '_ref' | '_id'>,
): Location => ({
  _ref: `location-${slug}`,
  _id: `location-${slug}`,
  ...place,
})

export const fixtureWings: WingReview[] = [
  {
    _id: 'wings-neighborhood-buffalo',
    _type: 'wingReview',
    _createdAt: '2025-02-12T12:00:00.000Z',
    _updatedAt: '2025-02-12T12:00:00.000Z',
    title: 'Neighborhood Buffalo',
    slug: 'neighborhood-buffalo',
    publishedAt: '2025-02-12T12:00:00.000Z',
    orderRank: '0|100000:',
    mainListRole: 'buffalo',
    location: fixtureLocation('neighborhood-tavern', {
      name: 'Neighborhood Tavern',
      city: 'Columbus',
      address: '18 Tavern Row',
      state: 'OH',
      zip: '43201',
      url: 'https://neighborhood-tavern.example.com',
    }),
    visitedAt: '2025-02-11',
    order: {
      styleOrFlavor: 'Buffalo',
      heat: 'Medium',
      pieceCount: 10,
      sides: ['Celery', 'Blue cheese'],
    },
    price: { amountCents: 1650, currency: 'USD' },
    grade: 'A+',
    heroImage: fixtureImage(
      'photo-1527477396000-e27163b481c2',
      'A plate of sauced chicken wings',
    ),
    notes: [
      ...block(
        'first',
        'Crisp skin, a bright vinegar tang, and just enough heat. The fry is hard enough to hold the sauce without going brittle, and the drums come out as dry as the flats.',
      ),
      ...block(
        'second',
        'The sauce leans vinegar over butter, so it stays sharp through a full order instead of turning heavy by the last piece. Medium here lands where most kitchens put hot.',
      ),
      {
        ...fixtureImage(
          'photo-1527477396000-e27163b481c2',
          'A drum and a flat pulled from the basket',
        ),
        _key: 'wide-image',
        _type: 'imageWithAlt' as const,
        caption: 'Ten pieces, split evenly between drums and flats.',
        display: 'wide' as const,
      },
      ...block(
        'third',
        'Celery arrives cold and cut the same day, and the blue cheese is thick enough to sit on a flat rather than run off it. Both come in portions that actually match ten wings.',
      ),
      ...block(
        'fourth',
        'The kitchen sends them out in under fifteen minutes on a full Tuesday night, which is the part I keep coming back for.',
      ),
      {
        ...fixtureImage(
          'photo-1527477396000-e27163b481c2',
          'The empty basket at the end of the order',
        ),
        _key: 'full-image',
        _type: 'imageWithAlt' as const,
        caption: 'Nothing left but the celery.',
        display: 'full' as const,
      },
      ...block(
        'fifth',
        'Worth the trip when a plain Buffalo order is what you want, and cheap enough that a second basket is never a real decision.',
      ),
    ],
  },
  {
    _id: 'wings-smokehouse-dry-rub',
    _type: 'wingReview',
    _createdAt: '2025-02-20T12:00:00.000Z',
    _updatedAt: '2025-02-20T12:00:00.000Z',
    title: 'Smokehouse Dry Rub Wings',
    slug: 'smokehouse-dry-rub-wings',
    publishedAt: '2025-02-20T12:00:00.000Z',
    orderRank: '0|200000:',
    mainListRole: 'bestNonBuffalo',
    location: fixtureLocation('eastside-smokehouse', {
      name: 'Eastside Smokehouse',
      city: 'Columbus',
      address: '402 Oak Street',
      state: 'OH',
      zip: '43205',
    }),
    visitedAt: '2025-02-19',
    order: { styleOrFlavor: 'Dry rub', heat: 'Mild', pieceCount: 8 },
    price: { amountCents: 1400, currency: 'USD' },
    grade: 'A',
    heroImage: fixtureImage(
      'photo-1527477396000-e27163b481c2',
      'Smoked chicken wings dusted with a dark spice rub',
    ),
    notes: paragraph('Deep smoke, dry and craggy, no sauce needed.'),
  },
  {
    _id: 'wings-corner-bar-honey-hot',
    _type: 'wingReview',
    _createdAt: '2025-03-04T12:00:00.000Z',
    _updatedAt: '2025-03-04T12:00:00.000Z',
    title: 'Corner Bar Honey Hot',
    slug: 'corner-bar-honey-hot',
    publishedAt: '2025-03-04T12:00:00.000Z',
    orderRank: '0|300000:',
    mainListRole: 'none',
    location: fixtureLocation('the-corner-bar', {
      name: 'The Corner Bar',
      city: 'Columbus',
      address: '7 Corner Street',
      state: 'OH',
      zip: '43215',
      visitCount: 2,
    }),
    visitedAt: '2025-03-03',
    order: { styleOrFlavor: 'Honey hot', heat: 'Hot', pieceCount: 12 },
    grade: 'B+',
    // The Corner Bar Buffalo page shows this one as a sibling, so its photo is
    // the fixture build's decorative alt="" thumbnail.
    heroImage: fixtureImage(
      'photo-1527477396000-e27163b481c2',
      'Wings glazed in a glossy honey hot sauce',
    ),
    notes: paragraph('Sweet up front, genuinely hot on the finish.'),
  },
  {
    _id: 'wings-corner-bar-buffalo',
    _type: 'wingReview',
    _createdAt: '2025-03-04T12:00:00.000Z',
    _updatedAt: '2025-03-04T12:00:00.000Z',
    title: 'The Corner Bar Buffalo',
    slug: 'corner-bar-buffalo',
    publishedAt: '2025-03-04T12:00:00.000Z',
    orderRank: '0|350000:',
    mainListRole: 'buffalo',
    location: fixtureLocation('the-corner-bar', {
      name: 'The Corner Bar',
      city: 'Columbus',
      address: '7 Corner Street',
      state: 'OH',
      zip: '43215',
      visitCount: 2,
    }),
    visitedAt: '2025-03-03',
    order: { styleOrFlavor: 'Buffalo', heat: 'Medium', pieceCount: 12 },
    grade: 'B',
    notes: paragraph('Plain and dependable, a step behind the honey hot.'),
  },
  {
    _id: 'wings-arena-concession',
    _type: 'wingReview',
    _createdAt: '2025-03-18T12:00:00.000Z',
    _updatedAt: '2025-03-18T12:00:00.000Z',
    title: 'Arena Concession Wings',
    slug: 'arena-concession-wings',
    publishedAt: '2025-03-18T12:00:00.000Z',
    orderRank: '0|400000:',
    mainListRole: 'buffalo',
    location: fixtureLocation('downtown-arena', {
      name: 'Downtown Arena',
      city: 'Columbus',
      address: '1 Arena Plaza',
      state: 'OH',
      zip: '43215',
    }),
    visitedAt: '2025-03-17',
    order: { styleOrFlavor: 'Buffalo', pieceCount: 6 },
    price: { amountCents: 1899, currency: 'USD' },
    grade: 'C',
    notes: paragraph('Warm, soft, and priced like they were not.'),
  },
  {
    _id: 'wings-gas-station',
    recommendationStatus: 'notRecommended',
    _type: 'wingReview',
    _createdAt: '2025-04-02T12:00:00.000Z',
    _updatedAt: '2025-04-02T12:00:00.000Z',
    title: 'Gas Station Case Wings',
    slug: 'gas-station-case-wings',
    publishedAt: '2025-04-02T12:00:00.000Z',
    mainListRole: 'none',
    location: fixtureLocation('highway-33-fuel-stop', {
      name: 'Highway 33 Fuel Stop',
      city: 'Marysville',
      address: '3300 Highway 33',
      state: 'OH',
      zip: '43040',
    }),
    visitedAt: '2025-04-01',
    order: { styleOrFlavor: 'Whatever was left', pieceCount: 4 },
    grade: 'F',
    notes: paragraph('A decision, not a meal. Reported here for completeness.'),
  },
]

export const fixtureNaBeers: NaBeer[] = [
  {
    _id: 'na-bright-lager',
    _type: 'naBeer',
    _createdAt: '2025-03-02T12:00:00.000Z',
    _updatedAt: '2025-03-02T12:00:00.000Z',
    title: 'Bright Lager',
    slug: 'bright-lager',
    publishedAt: '2025-03-02T12:00:00.000Z',
    orderRank: '0|100000:',
    brewery: 'Good Times Brewing',
    style: 'Lager',
    abvPercent: 0.5,
    package: { amount: 355, unit: 'ml' },
    packageFormat: 'Can',
    boughtFrom: 'Corner Bottle Shop',
    purchasedAt: '2025-03-01',
    price: { amountCents: 399, currency: 'USD' },
    grade: 'A',
    heroImage: fixtureImage(
      'photo-1510812431401-41d2bd2722f3',
      'A chilled golden beer in a glass',
    ),
    notes: paragraph('Clean, bready, and easy to reach for at dinner.'),
  },
  {
    _id: 'na-hazy-zero',
    _type: 'naBeer',
    _createdAt: '2025-03-09T12:00:00.000Z',
    _updatedAt: '2025-03-09T12:00:00.000Z',
    title: 'Hazy Zero IPA',
    slug: 'hazy-zero-ipa',
    publishedAt: '2025-03-09T12:00:00.000Z',
    orderRank: '0|200000:',
    brewery: 'North Line Brewing',
    style: 'IPA',
    abvPercent: 0.4,
    package: { amount: 12, unit: 'fl-oz' },
    packageFormat: 'Can',
    grade: 'A-',
    heroImage: fixtureImage(
      'photo-1510812431401-41d2bd2722f3',
      'A cloudy pale beer in a stemmed glass',
    ),
    notes: paragraph('Real hop aroma, a little thin through the middle.'),
  },
  {
    _id: 'na-dark-roast-stout',
    _type: 'naBeer',
    _createdAt: '2025-03-23T12:00:00.000Z',
    _updatedAt: '2025-03-23T12:00:00.000Z',
    title: 'Dark Roast Stout',
    slug: 'dark-roast-stout',
    publishedAt: '2025-03-23T12:00:00.000Z',
    orderRank: '0|300000:',
    brewery: 'Kettle & Coal',
    style: 'Stout',
    abvPercent: 0.5,
    grade: 'B-',
    notes: paragraph('Coffee and cocoa, but it drinks watery when it warms.'),
  },
  // Crowned below the podium, so a ranked row wears the crown too.
  {
    _id: 'na-golden-hour-pils',
    _type: 'naBeer',
    _createdAt: '2025-03-30T12:00:00.000Z',
    _updatedAt: '2025-03-30T12:00:00.000Z',
    title: 'Golden Hour Pils',
    slug: 'golden-hour-pils',
    publishedAt: '2025-03-30T12:00:00.000Z',
    orderRank: '0|400000:',
    brewery: 'Good Times Brewing',
    style: 'Pilsner',
    abvPercent: 0.5,
    grade: 'S+',
    isCrowned: true,
    notes: paragraph('Crisp, floral, and gone before the glass warms up.'),
  },
  {
    _id: 'na-flat-tonic-brew',
    recommendationStatus: 'notRecommended',
    _type: 'naBeer',
    _createdAt: '2025-04-06T12:00:00.000Z',
    _updatedAt: '2025-04-06T12:00:00.000Z',
    title: 'Flat Tonic Brew',
    slug: 'flat-tonic-brew',
    publishedAt: '2025-04-06T12:00:00.000Z',
    brewery: 'Value Cellar',
    style: 'Pale ale',
    abvNote: 'Alcohol free',
    grade: 'D',
    notes: paragraph('Sweet, still, and closer to malt soda than to beer.'),
  },
]

export const fixtureReubens: ReubenReview[] = [
  {
    _id: 'reuben-rye-house',
    _type: 'reubenReview',
    _createdAt: '2025-03-14T12:00:00.000Z',
    _updatedAt: '2025-03-14T12:00:00.000Z',
    title: 'The Rye House Reuben',
    slug: 'the-rye-house-reuben',
    publishedAt: '2025-03-14T12:00:00.000Z',
    orderRank: '0|100000:',
    restaurant: 'The Rye House',
    location: { city: 'Columbus' },
    visitedAt: '2025-03-13',
    visitCount: 3,
    grade: 'S-',
    heroImage: fixtureImage(
      'photo-1550507992-eb63ffee0847',
      'A grilled sandwich cut in half on a plate',
    ),
    orderDetails: {
      meat: 'Corned beef',
      bread: 'Marbled rye',
      cheese: 'Swiss',
      sauerkraut: 'House-made',
      dressing: 'Thousand island',
      portion: 'Half is plenty',
      other: [{ label: 'Pickle', value: 'House dill spear' }],
    },
    price: { amountCents: 1875, currency: 'USD' },
    notes: paragraph('A tall, balanced sandwich with a proper griddled crust.'),
  },
  {
    _id: 'reuben-deli-counter',
    _type: 'reubenReview',
    _createdAt: '2025-03-28T12:00:00.000Z',
    _updatedAt: '2025-03-28T12:00:00.000Z',
    title: 'Deli Counter Reuben',
    slug: 'deli-counter-reuben',
    publishedAt: '2025-03-28T12:00:00.000Z',
    orderRank: '0|200000:',
    restaurant: 'Fifth Street Deli',
    location: { city: 'Columbus' },
    visitedAt: '2025-03-27',
    grade: 'A',
    heroImage: fixtureImage(
      'photo-1414235077428-338989a2e8c0',
      'A rye sandwich stacked high on a paper wrapper',
    ),
    orderDetails: {
      meat: 'Pastrami',
      bread: 'Light rye',
      cheese: 'Swiss',
      dressing: 'Russian',
    },
    price: { amountCents: 1650, currency: 'USD' },
    notes: paragraph('Generous meat, bread that gave up halfway through.'),
  },
  {
    _id: 'reuben-diner-classic',
    _type: 'reubenReview',
    _createdAt: '2025-04-11T12:00:00.000Z',
    _updatedAt: '2025-04-11T12:00:00.000Z',
    title: 'Diner Classic Reuben',
    slug: 'diner-classic-reuben',
    publishedAt: '2025-04-11T12:00:00.000Z',
    orderRank: '0|300000:',
    restaurant: 'Route 3 Diner',
    visitedAt: '2025-04-10',
    grade: 'B',
    orderDetails: { meat: 'Corned beef', bread: 'Marbled rye' },
    notes: paragraph('Exactly what the menu promised and nothing more.'),
  },
  {
    _id: 'reuben-pub-grill',
    recommendationStatus: 'notRecommended',
    _type: 'reubenReview',
    _createdAt: '2025-04-25T12:00:00.000Z',
    _updatedAt: '2025-04-25T12:00:00.000Z',
    // Padded on purpose: Studio accepts stray spaces, so the build must too.
    title: ' Pub Grill Reuben ',
    slug: 'pub-grill-reuben',
    publishedAt: '2025-04-25T12:00:00.000Z',
    restaurant: 'The Landing Pub',
    visitedAt: '2025-04-24',
    grade: 'C',
    orderDetails: { meat: 'Corned beef', sauerkraut: 'From a jar' },
    price: { amountCents: 1550, currency: 'USD' },
    notes: paragraph('Under-drained kraut turned the bottom slice to paste.'),
  },
]

export const fixtureSyrups: SyrupReview[] = [
  {
    _id: 'syrup-sweet-ontario',
    _type: 'syrupReview',
    orderRank: '0|100000:',
    _createdAt: '2024-09-20T12:00:00.000Z',
    _updatedAt: '2024-09-25T12:00:00.000Z',
    title: 'Sweet Ontario',
    slug: 'sweet-ontario',
    publishedAt: '2024-09-20T12:00:00.000Z',
    producer: 'Mountain Maple Products',
    mapleGrade: 'Amber, Rich Taste',
    origin: 'St. Joseph Island, Ontario',
    boughtFrom: 'Canada',
    volumeLiters: 0.5,
    price: { amountCents: 799, currency: 'USD' },
    grade: 'S+',
    isCrowned: true,
    heroImage: fixtureImage(
      'photo-1589985270826-4b7bb135bc9d',
      'A jug of amber maple syrup on a wooden table',
    ),
    notes: paragraph(
      "I didn't know the incredible wonders of pure maple syrup before trying this. It has the perfect maple syrup flavor without the disgusting taste of sweeteners. It's maple syrup in its purest form.",
    ),
  },
  {
    _id: 'syrup-skluzaceks',
    _type: 'syrupReview',
    orderRank: '0|200000:',
    _createdAt: '2024-09-22T12:00:00.000Z',
    _updatedAt: '2024-09-25T12:00:00.000Z',
    title: 'Skluzaceks',
    slug: 'skluzaceks',
    publishedAt: '2024-09-22T12:00:00.000Z',
    producer: 'Skluzacek Family, LLC',
    origin: 'New Prague, Minnesota',
    boughtFrom: '320th Street, New Prague',
    price: { amountCents: 799, currency: 'USD' },
    grade: 'S-',
    heroImage: fixtureImage(
      'photo-1600271886742-f049cd451bba',
      'A glass bottle of dark maple syrup from a local farm',
    ),
    notes: paragraph(
      "A bit darker, a bit sweet, like the Hidden Springs. It's a local farm so this has bonus points, but still is lacking the pure maple syrup taste of Sweet Ontario.",
    ),
  },
  {
    _id: 'syrup-hidden-springs',
    _type: 'syrupReview',
    orderRank: '0|300000:',
    _createdAt: '2024-09-21T12:00:00.000Z',
    _updatedAt: '2024-09-25T12:00:00.000Z',
    title: 'Hidden Springs',
    slug: 'hidden-springs',
    publishedAt: '2024-09-21T12:00:00.000Z',
    producer: 'Hidden Springs Maple',
    mapleGrade: 'Amber, Rich Taste',
    origin: 'Putney, Vermont',
    boughtFrom: 'Amazon',
    volumeLiters: 0.946,
    price: { amountCents: 799, currency: 'USD' },
    grade: 'A',
    heroImage: fixtureImage(
      'photo-1589985270826-4b7bb135bc9d',
      'A jug of dark maple syrup on a wooden table',
    ),
    notes: paragraph(
      "A bit darker, and a bit too sweet. It's drastically sweet compared to Sweet Ontario, but decent maple syrup. Probably wouldn't recommend over other types.",
    ),
  },
  {
    _id: 'syrup-wild-country',
    _type: 'syrupReview',
    orderRank: '0|400000:',
    _createdAt: '2024-09-23T12:00:00.000Z',
    _updatedAt: '2024-09-25T12:00:00.000Z',
    title: 'Wild Country',
    slug: 'wild-country',
    publishedAt: '2024-09-23T12:00:00.000Z',
    producer: 'Wild Country Maple',
    origin: 'Lutsen, Minnesota',
    boughtFrom: '320th Street, New Prague',
    volumeLiters: 0.237,
    price: { amountCents: 799, currency: 'USD' },
    heroImage: fixtureImage(
      'photo-1600271886742-f049cd451bba',
      'A small glass bottle of dark maple syrup',
    ),
    notes: paragraph(
      'Quite good! Bit darker too, and not super sweet. This is quality pure maple syrup.',
    ),
  },
  {
    _id: 'syrup-hamel',
    recommendationStatus: 'notRecommended',
    _type: 'syrupReview',
    _createdAt: '2024-09-24T12:00:00.000Z',
    _updatedAt: '2024-09-25T12:00:00.000Z',
    title: 'Hamel',
    slug: 'hamel',
    publishedAt: '2024-09-24T12:00:00.000Z',
    producer: 'Hamel',
    origin: 'Minnesota',
    boughtFrom: "Jake's house",
    volumeLiters: 0.237,
    heroImage: fixtureImage(
      'photo-1587049352846-4a222e784d38',
      'An unopened tin of maple syrup on a kitchen counter',
    ),
    notes: paragraph("Never tasted! I'm curious because Jake says it's good."),
  },
  // The lightest record the Studio can publish: a title, a slug and the note
  // saying why, with no photo, producer, price or rank behind it.
  {
    _id: 'syrup-airport-gift-shop',
    recommendationStatus: 'notRecommended',
    _type: 'syrupReview',
    _createdAt: '2024-10-02T12:00:00.000Z',
    _updatedAt: '2024-10-02T12:00:00.000Z',
    title: 'Airport Gift Shop Syrup',
    slug: 'airport-gift-shop-syrup',
    notes: paragraph(
      'Pancake syrup wearing a maple leaf. Corn syrup first on the label.',
    ),
  },
]

export const fixturePosts: Post[] = [
  {
    _id: 'post-small-rituals',
    _type: 'post',
    _createdAt: '2025-03-21T12:00:00.000Z',
    _updatedAt: '2025-03-22T12:00:00.000Z',
    title: 'Small rituals, better cups',
    slug: 'small-rituals-better-cups',
    publishedAt: '2025-03-21T12:00:00.000Z',
    excerpt:
      'A few repeatable choices that make weekday coffee feel considered.',
    coverImage: fixtureImage(
      'photo-1442512595331-e89e73853f31',
      'Coffee being poured from a ceramic dripper',
    ),
    body: [
      {
        _key: 'paragraph',
        _type: 'block' as const,
        children: [
          { _key: 'span-0', _type: 'span' as const, text: 'The best ' },
          {
            _key: 'span-1',
            _type: 'span' as const,
            marks: ['morning-ritual-link'],
            text: 'morning ritual',
          },
          {
            _key: 'span-2',
            _type: 'span' as const,
            text: ' is one that makes room for paying attention.',
          },
        ],
        markDefs: [
          {
            _key: 'morning-ritual-link',
            _type: 'link',
            href: 'https://example.com/morning-rituals',
          },
        ],
        style: 'normal',
      },
      {
        _key: 'heading',
        _type: 'block' as const,
        children: [
          { _key: 'heading-span', _type: 'span' as const, text: 'The grind' },
        ],
        style: 'h2',
      },
      {
        _key: 'subheading',
        _type: 'block' as const,
        children: [
          {
            _key: 'subheading-span',
            _type: 'span' as const,
            text: 'Dial it in',
          },
        ],
        style: 'h3',
      },
      {
        _key: 'sub-subheading',
        _type: 'block' as const,
        children: [
          {
            _key: 'sub-subheading-span',
            _type: 'span' as const,
            text: 'Notes',
          },
        ],
        style: 'h4',
      },
      {
        _key: 'emphasis',
        _type: 'block' as const,
        children: [
          {
            _key: 'emphasis-span-0',
            _type: 'span' as const,
            text: 'Weigh it, ',
          },
          {
            _key: 'emphasis-span-1',
            _type: 'span' as const,
            marks: ['underline'],
            text: 'every time',
          },
          {
            _key: 'emphasis-span-2',
            _type: 'span' as const,
            marks: ['strike-through'],
            text: ' - eyeballing works',
          },
          { _key: 'emphasis-span-3', _type: 'span' as const, text: '.' },
        ],
        style: 'normal',
      },
      {
        ...fixtureImage(
          'photo-1442512595331-e89e73853f31',
          'A hand levelling coffee grounds in a dripper',
        ),
        _key: 'wide-image',
        _type: 'imageWithAlt' as const,
        caption: 'Level the bed before the first pour.',
        display: 'wide' as const,
      },
      {
        _key: 'callout',
        _type: 'callout' as const,
        tone: 'note' as const,
        content: [
          {
            _key: 'callout-paragraph',
            _type: 'block' as const,
            children: [
              {
                _key: 'callout-span',
                _type: 'span' as const,
                text: 'A cheap scale beats an expensive kettle.',
              },
            ],
            style: 'normal',
          },
        ],
      },
      {
        _key: 'code',
        _type: 'codeBlock' as const,
        language: 'text',
        filename: 'ratio.txt',
        code: '18g in\n300g out\n2:45 total',
      },
      {
        _key: 'divider',
        _type: 'divider' as const,
        variant: 'asterisks' as const,
      },
      {
        ...fixtureImage(
          'photo-1442512595331-e89e73853f31',
          'A finished cup of coffee on a wooden table',
        ),
        _key: 'full-image',
        _type: 'imageWithAlt' as const,
        caption: 'The payoff.',
        display: 'full' as const,
      },
    ],
    tags: ['coffee', 'recipes'],
  },
  {
    _id: 'post-a-table-for-two',
    _type: 'post',
    _createdAt: '2025-03-12T12:00:00.000Z',
    _updatedAt: '2025-03-12T12:00:00.000Z',
    title: 'A table for two',
    slug: 'a-table-for-two',
    publishedAt: '2025-03-12T12:00:00.000Z',
    excerpt: 'Notes from a lunch that was better than the sum of its parts.',
    body: [
      {
        _key: 'heading',
        _type: 'block' as const,
        children: [
          {
            _key: 'heading-span',
            _type: 'span' as const,
            text: 'The setting',
          },
        ],
        style: 'h2',
      },
      {
        _key: 'paragraph',
        _type: 'block' as const,
        children: [
          { _key: 'span', _type: 'span' as const, text: 'The lunch was ' },
          {
            _key: 'span-internal-link',
            _type: 'span' as const,
            marks: ['colombia-perky-link'],
            text: 'paired with a familiar coffee',
          },
          {
            _key: 'span-tail',
            _type: 'span' as const,
            text: ', simple, slow, and worth remembering.',
          },
        ],
        markDefs: [
          {
            _key: 'colombia-perky-link',
            _type: 'link',
            href: '/coffee/colombia-perky',
          },
        ],
        style: 'normal',
      },
      {
        _key: 'quote',
        _type: 'block' as const,
        children: [
          {
            _key: 'quote-span',
            _type: 'span' as const,
            text: 'Good food does not need to be complicated.',
          },
        ],
        style: 'blockquote',
      },
      {
        _key: 'list-item-1',
        _type: 'block' as const,
        children: [
          {
            _key: 'list-span-1',
            _type: 'span' as const,
            text: 'Order the rye',
          },
        ],
        listItem: 'bullet',
        style: 'normal',
      },
      {
        _key: 'list-item-2',
        _type: 'block' as const,
        children: [
          {
            _key: 'list-span-2',
            _type: 'span' as const,
            text: 'Ask for the sauce on the side',
          },
        ],
        listItem: 'bullet',
        style: 'normal',
      },
      {
        _key: 'number-item-1',
        _type: 'block' as const,
        children: [
          {
            _key: 'number-span-1',
            _type: 'span' as const,
            text: 'Arrive hungry',
          },
        ],
        listItem: 'number',
        style: 'normal',
      },
      {
        _key: 'number-item-2',
        _type: 'block' as const,
        children: [
          {
            _key: 'number-span-2',
            _type: 'span' as const,
            text: 'Leave satisfied',
          },
        ],
        listItem: 'number',
        style: 'normal',
      },
      {
        _key: 'code-paragraph',
        _type: 'block' as const,
        children: [
          { _key: 'code-span-0', _type: 'span' as const, text: 'Table for ' },
          {
            _key: 'code-span-1',
            _type: 'span' as const,
            marks: ['code'],
            text: 'two',
          },
        ],
        style: 'normal',
      },
      {
        _key: 'inline-image',
        _type: 'imageWithAlt' as const,
        ...fixtureImage(
          'photo-1414235077428-338989a2e8c0',
          'A rye sandwich cut in half on a wooden board',
        ),
        caption: 'The rye, cut and ready.',
      },
    ],
    tags: ['food', 'reubens'],
  },
]

const byPublishedDesc = <
  T extends { publishedAt?: string; _createdAt: string },
>(
  documents: T[],
): T[] =>
  [...documents].sort(
    (a, b) =>
      new Date(b.publishedAt ?? b._createdAt).getTime() -
      new Date(a.publishedAt ?? a._createdAt).getTime(),
  )

/** Recommended entries stay ranked first; non-recommendations are newest first. */
const byRank = <
  T extends {
    orderRank?: string
    recommendationStatus?: string
    publishedAt?: string
    _createdAt: string
  },
>(
  documents: T[],
): T[] =>
  [...documents].sort((a, b) => {
    const aNotRecommended = a.recommendationStatus === 'notRecommended'
    const bNotRecommended = b.recommendationStatus === 'notRecommended'
    if (aNotRecommended !== bNotRecommended) return aNotRecommended ? 1 : -1
    if (!aNotRecommended)
      return (a.orderRank ?? '').localeCompare(b.orderRank ?? '')
    return (
      new Date(b.publishedAt ?? b._createdAt).getTime() -
      new Date(a.publishedAt ?? a._createdAt).getTime()
    )
  })

const collections = {
  coffee: byRank(fixtureCoffee),
  wings: byRank(fixtureWings),
  'na-beers': byRank(fixtureNaBeers),
  reubens: byRank(fixtureReubens),
  syrup: byRank(fixtureSyrups),
  blog: byPublishedDesc(fixturePosts),
} as const

export const getFixtureCollection = <T extends keyof typeof collections>(
  name: T,
) => collections[name]

export const getFixtureDocument = (
  collection: keyof typeof collections,
  slug: string,
): ContentDocument | undefined =>
  collections[collection].find((document) => document.slug === slug)
