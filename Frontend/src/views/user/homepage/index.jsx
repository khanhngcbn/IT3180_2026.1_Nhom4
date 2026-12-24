import React, { useEffect, useMemo, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Flex,
  HStack,
  Icon,
  IconButton,
  SimpleGrid,
  Text,
  useColorModeValue,
} from '@chakra-ui/react';
import { CalendarIcon, ChevronLeftIcon, ChevronRightIcon } from '@chakra-ui/icons';
import Calendar from 'react-calendar';
import 'react-calendar/dist/Calendar.css';
import api from 'services/apiConfig';
import BlueMoonIntro from 'components/home/BlueMoonIntro';
import { useLanguage } from 'contexts/LanguageContext';
import { billTypeLabel } from 'utils/billType';
import { formatDate, formatMoney } from 'utils/vnFormat';
import { dateKey, groupUnpaidByDueDate } from 'utils/dueDates';

const firstOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1);

/** Trang chủ của cư dân: giới thiệu chung cư bên trái, Lịch BlueMoon (hạn đóng tiền) bên phải. */
const HomePage = () => {
  const { tr, language } = useLanguage();
  const textColor = useColorModeValue('gray.800', 'white');
  const subTextColor = useColorModeValue('gray.500', 'gray.300');
  const pageBg = useColorModeValue('gray.100', 'navy.900');
  const cardBg = useColorModeValue('white', 'navy.800');
  const panelBg = useColorModeValue('gray.50', 'navy.700');
  const [bills, setBills] = useState([]);
  const [selectedDay, setSelectedDay] = useState(null);
  const [month, setMonth] = useState(() => firstOfMonth(new Date()));

  useEffect(() => {
    let cancelled = false;
    api.get('/bills/list')
      .then((res) => { if (!cancelled) setBills(Array.isArray(res.data) ? res.data : []); })
      .catch(() => { if (!cancelled) setBills([]); });
    return () => { cancelled = true; };
  }, []);

  const dueByDay = useMemo(() => groupUnpaidByDueDate(bills), [bills]);
  const todayKey = dateKey(new Date());

  // Không chọn ngày: hiện các khoản sắp đến hạn (kể cả đã quá hạn) gần nhất
  const upcoming = useMemo(
    () => Object.keys(dueByDay).sort().flatMap((day) => dueByDay[day].map((b) => ({ ...b, day }))).slice(0, 5),
    [dueByDay],
  );
  const listed = selectedDay ? (dueByDay[selectedDay] || []).map((b) => ({ ...b, day: selectedDay })) : upcoming;

  const rawMonth = month.toLocaleDateString(language === 'vi' ? 'vi-VN' : 'en-US', { month: 'long', year: 'numeric' });
  const monthLabel = rawMonth.charAt(0).toUpperCase() + rawMonth.slice(1);
  const shiftMonth = (delta) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + delta, 1));

  return (
    <Box minH="100vh" bg={pageBg} py={8} px={4} mt={16}>
      <SimpleGrid templateColumns={{ base: '1fr', lg: '3fr 2fr' }} spacing={6} maxW="1200px" mx="auto" alignItems="start">
        <BlueMoonIntro />

        <Box bg={cardBg} borderRadius="2xl" shadow="lg" p={6}>
          <Flex align="center" justify="center" mb={4}>
            <Icon as={CalendarIcon} w={6} h={6} mr={2} color="brand.500" />
            <Text fontSize="2xl" fontWeight="700" color={textColor}>{tr('Lịch BlueMoon', 'BlueMoon Calendar')}</Text>
          </Flex>

          {/* Thanh chuyển tháng tự làm (không dùng nút của thư viện, vốn bị CSS chung ghi đè) */}
          <Flex align="center" justify="space-between" mb={3}>
            <IconButton
              aria-label={tr('Tháng trước', 'Previous month')}
              icon={<ChevronLeftIcon boxSize={7} />}
              onClick={() => shiftMonth(-1)}
              variant="brand"
              borderRadius="full"
              size="md"
            />
            <Box textAlign="center">
              <Text fontSize="lg" fontWeight="700" color={textColor}>{monthLabel}</Text>
              <Button size="xs" variant="link" colorScheme="purple" onClick={() => setMonth(firstOfMonth(new Date()))}>
                {tr('Về tháng này', 'This month')}
              </Button>
            </Box>
            <IconButton
              aria-label={tr('Tháng sau', 'Next month')}
              icon={<ChevronRightIcon boxSize={7} />}
              onClick={() => shiftMonth(1)}
              variant="brand"
              borderRadius="full"
              size="md"
            />
          </Flex>

          <Box
            sx={{
              '& .react-calendar': { border: 'none', width: '100%', fontFamily: 'inherit', background: 'transparent' },
              '& .react-calendar__month-view__weekdays': { fontSize: '12px', fontWeight: 700, textTransform: 'none', bg: panelBg, borderRadius: '10px', mb: '6px' },
              '& .react-calendar__month-view__weekdays abbr': { textDecoration: 'none' },
              // Ô ngày: cao bằng nhau, số ở giữa, chấm đỏ sát đáy
              '& .react-calendar__month-view__days__day': {
                position: 'relative', height: '46px !important', display: 'flex', alignItems: 'center',
                justifyContent: 'center', fontSize: '15px', borderRadius: '12px', paddingBottom: '6px !important',
                color: textColor,
              },
              '& .react-calendar__month-view__days__day:enabled:hover': { background: panelBg },
              '& .react-calendar__month-view__days__day--neighboringMonth': { color: 'gray.400' },
              '& .react-calendar__tile--now': { background: 'transparent', boxShadow: 'inset 0 0 0 2px #868CFF', fontWeight: 700 },
              '& .bm-due': { fontWeight: 700, color: 'red.500' },
              '& .react-calendar__tile--active, & .react-calendar__tile--active:enabled:hover, & .react-calendar__tile--active:enabled:focus': {
                background: '#4318ff', color: 'white', boxShadow: 'none',
              },
            }}
          >
            <Calendar
              locale={language === 'vi' ? 'vi-VN' : 'en-US'}
              showNavigation={false}
              minDetail="month"
              maxDetail="month"
              activeStartDate={month}
              onActiveStartDateChange={({ activeStartDate }) => activeStartDate && setMonth(firstOfMonth(activeStartDate))}
              value={selectedDay ? new Date(`${selectedDay}T00:00:00`) : null}
              onClickDay={(date) => {
                const key = dateKey(date);
                setSelectedDay((cur) => (cur === key ? null : key));
              }}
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

          <HStack spacing={4} mt={3} fontSize="xs" color={subTextColor} justify="center" wrap="wrap">
            <HStack spacing={1}><Box w="8px" h="8px" borderRadius="full" bg="red.500" /><Text>{tr('Hạn đóng tiền', 'Payment due')}</Text></HStack>
            <HStack spacing={1}><Box w="12px" h="12px" borderRadius="4px" boxShadow="inset 0 0 0 2px #868CFF" /><Text>{tr('Hôm nay', 'Today')}</Text></HStack>
          </HStack>

          <Box mt={4} bg={panelBg} borderRadius="xl" p={4}>
            <Flex justify="space-between" align="center" mb={2}>
              <Text fontWeight="700" color={textColor}>
                {selectedDay
                  ? tr(`Hạn đóng ngày ${formatDate(selectedDay)}`, `Due on ${formatDate(selectedDay)}`)
                  : tr('Sắp đến hạn', 'Coming up')}
              </Text>
              {selectedDay && (
                <Button size="xs" variant="ghost" onClick={() => setSelectedDay(null)}>{tr('Bỏ chọn', 'Clear')}</Button>
              )}
            </Flex>
            {listed.length === 0 ? (
              <Text fontSize="sm" color={subTextColor}>
                {selectedDay
                  ? tr('Không có khoản thu nào đến hạn ngày này.', 'No bills are due on this day.')
                  : tr('Không có khoản thu nào chưa thanh toán.', 'You have no unpaid bills.')}
              </Text>
            ) : (
              listed.map((bill) => (
                <Flex key={bill.id} justify="space-between" align="center" fontSize="sm" py={2}
                  borderTop="1px solid" borderColor="gray.200" _first={{ borderTop: 'none' }} color={textColor}>
                  <Box minW={0}>
                    <Text noOfLines={1}>{bill.description || `${bill.apartmentNumber} · ${billTypeLabel(bill.billType, tr)}`}</Text>
                    {!selectedDay && (
                      <Text fontSize="xs" color={bill.day < todayKey ? 'red.500' : subTextColor}>
                        {bill.day < todayKey ? tr('Quá hạn ', 'Overdue ') : tr('Hạn ', 'Due ')}{formatDate(bill.day)}
                      </Text>
                    )}
                  </Box>
                  <Badge colorScheme={bill.day < todayKey ? 'red' : 'purple'} fontSize="sm" px={2} py={1} borderRadius="md" ml={3} flexShrink={0} textTransform="none">
                    {formatMoney(bill.totalDue ?? bill.amount)} {tr('đ', 'VND')}
                  </Badge>
                </Flex>
              ))
            )}
          </Box>
        </Box>
      </SimpleGrid>
    </Box>
  );
};

export default HomePage;
