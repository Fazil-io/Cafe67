import React from 'react';
import Cafe67Logo from './Cafe67Logo';

/**
 * Legacy logo wrapper — redirects all imports cleanly to the Jungle Cafe 67 emblem.
 */
export default function KrishLogo({
  size = 'md',
  showTagline = false,
  className = '',
  linkTo = null,
}) {
  const mappedSize = ['sm', 'md', 'lg', 'xl'].includes(size) ? size : 'sm';
  const node = (
    <Cafe67Logo
      size={mappedSize}
      showWordmark={true}
      showLocation={Boolean(showTagline)}
      className={className}
    />
  );

  if (linkTo) {
    return (
      <a href={linkTo} className="inline-block cursor-pointer">
        {node}
      </a>
    );
  }
  return node;
}
