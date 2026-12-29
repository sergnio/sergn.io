import { createFileRoute, notFound } from '@tanstack/react-router'
import { ContentDetail } from '#/components/content-detail'
import { getDocument } from '#/lib/content.functions'
import { detailHead } from '#/lib/metadata'
import { heroPhoto } from '#/lib/page-photos'
import { photosDecoded } from '#/lib/photo-preload'

const ReubenDetail = () => <ContentDetail document={Route.useLoaderData()} />

export const Route = createFileRoute('/reubens/$slug')({
  loader: async ({ location, params, preload }) => {
    const document = await getDocument({
      data: { collection: 'reubens', slug: params.slug },
    })
    if (!document || document._type !== 'reubenReview') throw notFound()
    await photosDecoded([heroPhoto(document)], { location, preload })
    return document
  },
  head: ({ loaderData }) =>
    loaderData ? detailHead('reubens', loaderData) : {},
  component: ReubenDetail,
})
