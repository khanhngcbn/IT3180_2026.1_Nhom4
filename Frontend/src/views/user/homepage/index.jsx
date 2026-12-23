import React, { useEffect, useMemo, useState } from 'react';
import { Box, FormLabel, Icon, SimpleGrid, Text, useColorModeValue } from '@chakra-ui/react';
import { CalendarIcon } from '@chakra-ui/icons';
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
              '& .react-calendar': { border: 'none' },
              // Chấm đỏ nằm dưới số ngày
              '& .react-calendar__month-view__days__day': { flexDirection: 'column', alignItems: 'center', justifyContent: 'center' },
              // Ngày đang chọn: nền tím, chữ trắng, kể cả khi đang rê chuột (CSS chung làm chữ trắng trên nền trắng)
              '& .react-calendar__tile--active, & .react-calendar__tile--active:enabled:hover, & .react-calendar__tile--active:enabled:focus': {
                background: '#4318ff',
                color: 'white',
                borderRadius: '10px',
              },
            }}
          >
            <Calendar
              locale={language === 'vi' ? 'vi-VN' : 'en-US'}
              onClickDay={(date) => setSelectedDay(dateKey(date))}
              tileContent={({ date, view }) => {
                if (view !== 'month') return null;
                const due = dueByDay[dateKey(date)];
                if (!due) return null;
                return (
                  <Box
                    title={tr(`${due.length} khoản thu đến hạn`, `${due.length} bill(s) due`)}
                    aria-label={tr('Có khoản thu đến hạn', 'Bill due')}
                    w="6px" h="6px" borderRadius="full" bg="red.500" mx="auto" mt="2px"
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
