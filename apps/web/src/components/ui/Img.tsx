import Image, { type ImageProps } from 'next/image';

/** next/image wrapper: images from local/private hosts (e.g. dev S3 storage) are served unoptimized. */
export function Img(props: ImageProps) {
  const src = typeof props.src === 'string' ? props.src : '';
  const unoptimized = props.unoptimized ?? (src.startsWith('http://') || src.includes('placehold.co'));
  return <Image {...props} unoptimized={unoptimized} />;
}
