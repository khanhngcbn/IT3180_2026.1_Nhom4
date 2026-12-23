import React from 'react';
import { Box, Button, FormLabel, Icon, Image, SimpleGrid, Text, useColorModeValue } from '@chakra-ui/react';
import { CheckCircleIcon, InfoIcon } from '@chakra-ui/icons';
import playImg from 'assets/img/play.jpg';
import gymImg from 'assets/img/gym.jpg';
import { useLanguage } from 'contexts/LanguageContext';

const highlights = [
  ['Hệ thống an ninh 24/7 với camera giám sát và đội ngũ bảo vệ chuyên nghiệp.',
    '24/7 security system with surveillance cameras and a professional security team.'],
  ['Khu vui chơi trẻ em, phòng gym, hồ bơi và công viên xanh ngay trong khuôn viên.',
    'Children’s playground, gym, swimming pool, and green park right on the premises.'],
  ['Hệ thống quản lý tòa nhà thông minh, hỗ trợ cư dân qua ứng dụng.',
    'Smart building management system supporting residents through the app.'],
  ['Gần các tiện ích công cộng như trường học, bệnh viện và trung tâm thương mại.',
    'Close to public amenities such as schools, hospitals, and shopping centers.'],
];

/** Khung giới thiệu chung cư BlueMoon trên trang chủ (dùng cho cả Ban quản lý và cư dân). */
const BlueMoonIntro = (props) => {
  const { tr } = useLanguage();
  const textColor = useColorModeValue('gray.800', 'white');
  const subTextColor = useColorModeValue('gray.600', 'gray.200');
  const cardBg = useColorModeValue('white', 'navy.800');

  return (
    <Box bg={cardBg} borderRadius="2xl" shadow="lg" p={6} {...props}>
      <FormLabel display="flex" ms="4px" fontSize="sm" fontWeight="500" color={textColor} mb="8px"
        justifyContent="center" alignItems="center">
        <Icon as={InfoIcon} w={6} h={6} mr={2} color="blue.500" />
        <Text fontSize="2xl" fontWeight="700">{tr('Giới thiệu về BlueMoon', 'About BlueMoon')}</Text>
      </FormLabel>
      <Box color={subTextColor} lineHeight="tall" mb={4}>
        <Text>
          {tr('Chung cư ', '')}
          <strong>BlueMoon</strong>
          {tr(
            ' là một khu dân cư hiện đại tọa lạc tại trung tâm thành phố, được thiết kế để mang lại cuộc sống tiện nghi và đẳng cấp cho cư dân. Được thành lập vào năm 2015, BlueMoon đã trở thành biểu tượng của sự sang trọng và thân thiện với môi trường.',
            ' Apartment is a modern residential complex in the heart of the city, designed to provide comfortable and refined living for residents. Established in 2015, BlueMoon has become a symbol of elegance and eco-friendly living.'
          )}
        </Text>
        <Text fontWeight="700" mt={4}>{tr('Tính năng nổi bật:', 'Key Highlights:')}</Text>
        <Box as="ul" pl={2} listStyleType="none">
          {highlights.map(([vi, en]) => (
            <Box as="li" key={en} display="flex" alignItems="center" mt={1}>
              <Icon as={CheckCircleIcon} w={4} h={4} mr={2} color="green.500" flexShrink={0} />
              {tr(vi, en)}
            </Box>
          ))}
        </Box>
        <Text mt={4}>
          <strong>{tr('Lịch sử:', 'History:')}</strong>{' '}
          {tr(
            'BlueMoon được phát triển bởi tập đoàn bất động sản hàng đầu, với mục tiêu tạo ra một cộng đồng bền vững và gắn kết.',
            'BlueMoon was developed by a leading real estate group with the goal of creating a sustainable and connected community.'
          )}
        </Text>
        <Text mt={4}>
          <strong>{tr('Địa chỉ:', 'Address:')}</strong>{' '}
          {tr('Số một trong lòng SE 04, đường Đại Cồ Việt, Hà Nội, Việt Nam.', 'No. 1 SE 04, Dai Co Viet Street, Hanoi, Vietnam.')}
        </Text>
      </Box>
      <SimpleGrid columns={2} spacing={4}>
        {[[playImg, tr('Khu vui chơi', 'Play Area')], [gymImg, tr('Phòng gym', 'Gym')]].map(([src, alt]) => (
          <Image key={alt} src={src} alt={alt} borderRadius="lg" w="100%" h="200px" objectFit="cover"
            _hover={{ transform: 'scale(1.03)', transition: 'transform 0.3s ease-in-out' }} />
        ))}
      </SimpleGrid>
    </Box>
  );
};

export default BlueMoonIntro;
