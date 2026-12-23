import React from 'react';
import { Box, useColorModeValue } from '@chakra-ui/react';
import BlueMoonIntro from 'components/home/BlueMoonIntro';

/** Trang chủ của Ban quản lý: chỉ có phần giới thiệu. */
const HomePage = () => {
  const pageBg = useColorModeValue('gray.100', 'navy.900');
  return (
    <Box minH="100vh" bg={pageBg} py={8} px={4} mt={16}>
      <BlueMoonIntro maxW="1000px" mx="auto" />
    </Box>
  );
};

export default HomePage;
