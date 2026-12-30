import { createFileRoute } from '@tanstack/react-router'
import { WingRules } from '#/components/wing-rules'
import { breadcrumbJsonLd, collectionTitles, pageHead } from '#/lib/metadata'
import { wingRulesPath } from '#/lib/wings'

const title = 'How wings are ranked'

export const Route = createFileRoute('/wings/how-we-rank')({
  head: () => ({
    ...pageHead({
      preloadSans: true,
      description:
        'How the wings on sergn.io are judged, listed, and graded: what the rank number and the S, A, B letter each mean.',
      path: wingRulesPath,
      title,
    }),
    scripts: [
      {
        type: 'application/ld+json',
        children: breadcrumbJsonLd([
          { name: collectionTitles.wings, path: '/wings' },
          { name: title, path: wingRulesPath },
        ]),
      },
    ],
  }),
  component: WingRules,
})
