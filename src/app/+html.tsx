import { ScrollViewStyleReset } from 'expo-router/html';
import { type PropsWithChildren } from 'react';

/**
 * This file only runs on web. It wraps every web page with the root
 * `<html>`/`<body>` document. Without `ScrollViewStyleReset` here, `html`,
 * `body`, and `#root` have no defined height on web, so every `flex-1`
 * RN view collapses to its content size instead of filling the viewport.
 * https://docs.expo.dev/router/reference/static-rendering/#root-html
 */
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <ScrollViewStyleReset />
      </head>
      <body>{children}</body>
    </html>
  );
}
