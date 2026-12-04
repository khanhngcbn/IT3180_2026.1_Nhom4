import React from 'react';
import { Box } from '@chakra-ui/react';

export function VietnamFlag({ h = '18px', w = '26px', ...props }) {
  return (
    <Box
      as="span"
      display="inline-flex"
      alignItems="center"
      justifyContent="center"
      h={h}
      w={w}
      borderRadius="3px"
      overflow="hidden"
      flexShrink={0}
      boxShadow="0 0 0 1px rgba(0, 0, 0, 0.1)"
      {...props}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 30 20"
        width="100%"
        height="100%"
        style={{ display: 'block' }}
      >
        <rect width="30" height="20" fill="#DA251D" />
        <polygon
          fill="#FFFF00"
          points="15,4 16.76,9.41 22.46,9.41 17.85,12.76 19.61,18.18 15,14.83 10.39,18.18 12.15,12.76 7.54,9.41 13.24,9.41"
        />
      </svg>
    </Box>
  );
}

export function UkFlag({ h = '18px', w = '26px', ...props }) {
  return (
    <Box
      as="span"
      display="inline-flex"
      alignItems="center"
      justifyContent="center"
      h={h}
      w={w}
      borderRadius="3px"
      overflow="hidden"
      flexShrink={0}
      boxShadow="0 0 0 1px rgba(0, 0, 0, 0.1)"
      {...props}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 60 40"
        width="100%"
        height="100%"
        style={{ display: 'block' }}
      >
        <clipPath id="uk-flag-clip">
          <rect width="60" height="40" />
        </clipPath>
        <g clipPath="url(#uk-flag-clip)">
          <rect width="60" height="40" fill="#012169" />
          <path d="M0,0 L60,40 M60,0 L0,40" stroke="#FFFFFF" strokeWidth="8" />
          <path d="M0,0 L60,40 M60,0 L0,40" stroke="#C8102E" strokeWidth="4" />
          <path d="M30,0 L30,40 M0,20 L60,20" stroke="#FFFFFF" strokeWidth="12" />
          <path d="M30,0 L30,40 M0,20 L60,20" stroke="#C8102E" strokeWidth="7" />
        </g>
      </svg>
    </Box>
  );
}
