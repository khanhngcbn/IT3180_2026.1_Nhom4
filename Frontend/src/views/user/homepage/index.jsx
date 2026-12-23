import React, { useEffect, useMemo, useState } from 'react';
import { Box, FormLabel, Icon, SimpleGrid, Text, useColorModeValue } from '@chakra-ui/react';
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from '@chakra-ui/icons';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import api from 'services/apiConfig';
import BlueMoonIntro from 'components/home/BlueMoonIntro';
import { useLanguage } from 'contexts/LanguageContext';
import { billTypeLabel } from 'utils/billType';
import { formatDate, formatMoney } from 'utils/vnFormat';
import { dateKey, groupUnpaidByDueDate } from 'utils/dueDates';

/** Trang chủ của cư dân: giới thiệu chung cư bên trái, lịch hạn đóng tiền bên phải. */
const HomePage = () => {
  const { tr, language } = useLanguage();
  const textColor = useColorModeValue('gray.800', 'white');
  const subTextColor = useColorModeValue('gray.600', 'gray.300');
  const pageBg = useColorModeValue('gray.100', 'navy.900');
  const cardBg = useColorModeValue('white', 'navy.800');
  const [bills, setBills] = useState([]);
  const [selectedDay, setSelectedDay] = useState(null);

  useEffect(() => {
    let cancelled = false;
    api.get('/bills/list')
      .then((res) => { if (!cancelled) setBills(Array.isArray(res.data) ? res.data : []); })
      .catch(() => { if (!cancelled) setBills([]); });
    return () => { cancelled = true; };
  }, []);

  const dueByDay = useMemo(() => groupUnpaidByDueDate(bills), [bills]);
  const selectedBills = selectedDay ? dueByDay[selectedDay] || [] : [];

  return (
    <Box minH="100vh" bg={pageBg} py={8} px={4} mt={16}>
      <SimpleGrid templateColumns={{ base: '1fr', lg: '3fr 2fr' }} spacing={6} maxW="1200px" mx="auto" alignItems="start">
        <BlueMoonIntro />

        <Box bg={cardBg} borderRadius="2xl" shadow="lg" p={6}>
          <FormLabel display="flex" ms="4px" fontSize="sm" fontWeight="500" color={textColor} mb="8px"
            justifyContent="center" alignItems="center">
            <Icon as={CalendarIcon} w={6} h={6} mr={2} color="blue.500" />
            <Text fontSize="2xl" fontWeight="700">{tr('Lịch hạn đóng tiền', 'Payment Due Calendar')}</Text>
          </FormLabel>
          <Box
            display="flex"
            justifyContent="center"
            sx={{
              '& .react-calendar': { border: 'none', width: '100%', maxW: '380px', fontFamily: 'inherit' },
              // Thanh chuyển tháng: nút tròn, mũi tên to, rê chuột đổi màu
              '& .react-calendar__navigation': { alignItems: 'center', mb: '12px', height: '44px' },
              '& .react-calendar__navigation__label': { fontSize: '17px', fontWeight: 700, bg: 'transparent !important' },
              '& .react-calendar__navigation__arrow': {
                minW: '40px !important', w: '40px', h: '40px', borderRadius: '50%',
                bg: 'brand.500', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'background 0.15s',
              },
              '& .react-calendar__navigation__arrow:enabled:hover, & .react-calendar__navigation__arrow:enabled:focus': {
                bg: 'brand.600',
              },
              '& .react-calendar__month-view__weekdays': { fontSize: '12px', textTransform: 'none' },
              '& .react-calendar__month-view__weekdays abbr': { textDecoration: 'none' },
              // Ô ngày: cao bằng nhau, số luôn ở giữa, chấm đỏ nằm sát đáy ô
              '& .react-calendar__month-view__days__day': {
                position: 'relative', height: '46px !important', display: 'flex', alignItems: 'center',
                justifyContent: 'center', fontSize: '15px', borderRadius: '10px', paddingBottom: '6px !important',
              },
              '& .react-calendar__month-view__days__day--neighboringMonth': { color: 'gray.400' },
              '& .react-calendar__tile--now': { bg: 'transparent', border: '2px solid', borderColor: 'brand.300', fontWeight: 700 },
              '& .bm-due': { fontWeight: 700, color: 'red.500' },
              // Ngày đang chọn: nền tím, chữ trắng, kể cả khi đang rê chuột
              '& .react-calendar__tile--active, & .react-calendar__tile--active:enabled:hover, & .react-calendar__tile--active:enabled:focus': {
                background: '#4318ff', color: 'white', borderColor: '#4318ff',
              },
            }}
          >
            <Calendar
              locale={language === 'vi' ? 'vi-VN' : 'en-US'}
              onClickDay={(date) => setSelectedDay(dateKey(date))}
              prev2Label={null}
              next2Label={null}
              prevLabel={<ChevronLeftIcon boxSize={6} aria-label={tr('Tháng trước', 'Previous month')} />}
              nextLabel={<ChevronRightIcon boxSize={6} aria-label={tr('Tháng sau', 'Next month')} />}
              tileClassName={({ date, view }) => (view === 'month' && dueByDay[dateKey(date)] ? 'bm-due' : null)}
              tileContent={({ date, view }) => {
                if (view !== 'month') return null;
                const due = dueByDay[dateKey(date)];
                if (!due) return null;
                return (
                  <Box
                    title={tr(`${due.length} khoản thu đến hạn`, `${due.length} bill(s) due`)}
                    aria-label={tr('Có khoản thu đến hạn', 'Bill due')}
                    position="absolute" bottom="6px" left="50%" transform="translateX(-50%)"
                    w="6px" h="6px" borderRadius="full" bg="red.500"
                  />
                );
              }}
            />
          </Box>
          <Box display="flex" alignItems="center" mt={3} fontSize="sm" color={subTextColor}>
            <Box w="8px" h="8px" borderRadius="full" bg="red.500" mr={2} />
            {tr('Ngày có khoản thu chưa thanh toán đến hạn', 'Day with an unpaid bill due')}
          </Box>
          {selectedDay && (
            <Box mt={4}>
              <Text fontWeight="700" color={textColor} mb={2}>
                {tr(`Hạn đóng ngày ${formatDate(selectedDay)}`, `Due on ${formatDate(selectedDay)}`)}
              </Text>
              {selectedBills.length === 0 ? (
                <Text fontSize="sm" color={subTextColor}>
                  {tr('Không có khoản thu nào đến hạn ngày này.', 'No bills are due on this day.')}
                </Text>
              ) : (
                selectedBills.map((bill) => (
                  <Box key={bill.id} display="flex" justifyContent="space-between" fontSize="sm" py={1}
                    borderBottom="1px solid" borderColor="gray.100" color={textColor}>
                    <Text>{bill.description || `${bill.apartmentNumber} · ${billTypeLabel(bill.billType, tr)}`}</Text>
                    <Text fontWeight="600">{formatMoney(bill.amount)} {tr('đ', 'VND')}</Text>
                  </Box>
                ))
              )}
            </Box>
          )}
        </Box>
      </SimpleGrid>
    </Box>
  );
};

export default HomePage;
