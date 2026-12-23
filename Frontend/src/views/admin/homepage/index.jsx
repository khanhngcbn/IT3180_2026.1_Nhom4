import React, { useEffect, useMemo, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  ButtonGroup,
  Flex,
  Grid,
  GridItem,
  Icon,
  SimpleGrid,
  Skeleton,
  Table,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
  useColorModeValue,
} from '@chakra-ui/react';
import {
  MdApartment,
  MdArrowOutward,
  MdAssignment,
  MdCalendarMonth,
  MdChevronRight,
  MdChecklist,
  MdHandshake,
  MdHourglassEmpty,
  MdNotificationsNone,
  MdOutlineAttachMoney,
  MdPeopleOutline,
  MdPercent,
  MdBuild,
} from 'react-icons/md';
import Chart from 'react-apexcharts';
import { useNavigate } from 'react-router-dom';
import api from 'services/apiConfig';
import { useLanguage } from 'contexts/LanguageContext';
import { complaintTypeLabel } from 'utils/complaintType';
import { formatDate, formatDateTime } from 'utils/vnFormat';
import { residentStatusLabel } from 'utils/residents';
import {
  complaintStatusView,
  complaintsForTab,
  formatRate,
  isMaintenance,
  monthLabel,
  toMillions,
} from 'utils/dashboard';

const CHART_COLORS = { need: '#C7DBF3', paid: '#4F7FB8', unpaid: '#8C5E1E' };
const DONUT_COLORS = ['#26466D', '#5B84B1', '#C7DBF3'];

/** Khung thẻ của dashboard (đặt ngoài component chính để biểu đồ không bị vẽ lại khi đổi tab). */
const Card = ({ children, ...rest }) => {
  const bg = useColorModeValue('white', 'navy.800');
  const border = useColorModeValue('gray.200', 'whiteAlpha.200');
  return <Box bg={bg} border="1px solid" borderColor={border} borderRadius="14px" {...rest}>{children}</Box>;
};

/** Trang chủ Ban quản lý: số liệu tổng quan, yêu cầu cư dân, thu phí, thông báo và việc cần làm. */
const AdminDashboard = () => {
  const { tr } = useLanguage();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [tab, setTab] = useState('latest');

  const pageBg = useColorModeValue('#F4F7FB', 'navy.900');
  const cardBg = useColorModeValue('white', 'navy.800');
  const border = useColorModeValue('gray.200', 'whiteAlpha.200');
  const text = useColorModeValue('gray.800', 'white');
  const muted = useColorModeValue('gray.500', 'gray.400');
  const headBg = useColorModeValue('#EEF3FA', 'navy.700');
  const iconBg = useColorModeValue('#EEF3FA', 'navy.700');
  const highlightBg = useColorModeValue('#FFFBEB', 'whiteAlpha.100');
  const chartText = useColorModeValue('#4A5568', '#CBD5E0');
  const chartValue = useColorModeValue('#1A202C', '#FFFFFF');
  const donutStroke = useColorModeValue('#fff', '#111c44');

  useEffect(() => {
    let cancelled = false;
    api.get('/admin/dashboard')
      .then((res) => { if (!cancelled) setData(res.data); })
      .catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; };
  }, []);

  const monthly = useMemo(() => data?.fees?.monthly || [], [data]);
  const byStatus = data?.residents?.byStatus || {};
  const residentTotal = data?.residents?.total || 0;
  const complaints = complaintsForTab(data?.complaints?.latest, tab);
  const notifications = data?.notifications || [];
  const maintenance = notifications.filter((n) => isMaintenance(n.message));
  const pending = data?.complaints?.pending || 0;
  const inProgress = data?.complaints?.inProgress || 0;

  const CardFooter = ({ label, to }) => (
    <Flex
      as="button"
      onClick={() => navigate(to)}
      w="100%"
      justify="space-between"
      align="center"
      px={5}
      py={3}
      borderTop="1px solid"
      borderColor={border}
      color={muted}
      fontSize="sm"
      _hover={{ color: 'brand.500' }}
    >
      <Text>{label}</Text>
      <Icon as={MdChevronRight} />
    </Flex>
  );

  const StatCard = ({ title, value, unit, note, icon, to, highlight }) => (
    <Card
      p={4}
      cursor="pointer"
      onClick={() => navigate(to)}
      borderColor={highlight ? 'orange.300' : border}
      bg={highlight ? highlightBg : cardBg}
      _hover={{ boxShadow: 'md' }}
      transition="box-shadow .15s"
    >
      <Flex justify="space-between" align="flex-start">
        <Text fontSize="sm" color={muted}>{title}</Text>
        <Flex w="32px" h="32px" borderRadius="8px" bg={highlight ? 'orange.100' : iconBg} align="center" justify="center">
          <Icon as={icon} color={highlight ? 'orange.500' : 'brand.500'} />
        </Flex>
      </Flex>
      <Skeleton isLoaded={!!data || error} mt={2}>
        <Flex align="baseline" gap={1}>
          <Text fontSize="2xl" fontWeight="700" color={text} lineHeight="1.2">{value ?? '—'}</Text>
          {unit && <Text fontSize="sm" color={muted}>{unit}</Text>}
        </Flex>
      </Skeleton>
      <Flex justify="space-between" align="center" mt={2}>
        <Text fontSize="xs" color={muted} noOfLines={1}>{note}</Text>
        <Icon as={MdArrowOutward} color={muted} boxSize={3} />
      </Flex>
    </Card>
  );

  const barOptions = {
    chart: { toolbar: { show: false }, fontFamily: 'inherit' },
    colors: [CHART_COLORS.need, CHART_COLORS.paid, CHART_COLORS.unpaid],
    plotOptions: { bar: { columnWidth: '55%', borderRadius: 3 } },
    dataLabels: { enabled: false },
    legend: { position: 'top', horizontalAlign: 'right', labels: { colors: chartText } },
    xaxis: { categories: monthly.map((m) => monthLabel(m.month)), labels: { style: { colors: chartText } } },
    yaxis: { labels: { style: { colors: chartText }, formatter: (v) => toMillions(v * 1_000_000) } },
    grid: { borderColor: 'rgba(160,174,192,0.25)', strokeDashArray: 4 },
    tooltip: { y: { formatter: (v) => `${toMillions(v * 1_000_000)} ${tr('triệu', 'million')} VNĐ` } },
  };
  const barSeries = [
    { name: tr('Cần thu', 'Billed'), data: monthly.map((m) => +(m.total / 1_000_000).toFixed(2)) },
    { name: tr('Đã thu', 'Collected'), data: monthly.map((m) => +(m.paid / 1_000_000).toFixed(2)) },
    { name: tr('Chưa thu', 'Outstanding'), data: monthly.map((m) => +(m.unpaid / 1_000_000).toFixed(2)) },
  ];

  const statusKeys = ['THUONGTRU', 'TAMTRU', 'TAMVANG'];
  const donutSeries = statusKeys.map((k) => byStatus[k] || 0);
  const donutOptions = {
    chart: { fontFamily: 'inherit' },
    labels: statusKeys.map((k) => residentStatusLabel(k, tr)),
    colors: DONUT_COLORS,
    legend: { show: false },
    dataLabels: { enabled: false },
    stroke: { width: 2, colors: [donutStroke] },
    // Nhãn giữa do biểu đồ tự vẽ nên luôn đúng tâm vòng tròn
    plotOptions: {
      pie: {
        donut: {
          size: '72%',
          labels: {
            show: true,
            value: { show: true, fontSize: '28px', fontWeight: 700, color: chartValue, offsetY: -10 },
            name: { show: true, fontSize: '13px', color: chartText, offsetY: 24 },
            total: {
              show: true,
              showAlways: true,
              label: tr('cư dân', 'residents'),
              fontSize: '13px',
              fontWeight: 400,
              color: chartText,
              formatter: () => String(residentTotal),
            },
          },
        },
      },
    },
    tooltip: { y: { formatter: (v) => `${v} ${tr('cư dân', 'residents')}` } },
  };

  const currentMonth = monthLabel(data?.fees?.month);

  return (
    <Box bg={pageBg} pt={{ base: '130px', md: '90px' }} pb={8} px={{ base: 2, md: 0 }}>
      {error && (
        <Card p={4} mb={4} borderColor="red.300">
          <Text color="red.500">{tr('Không tải được số liệu dashboard.', 'Could not load the dashboard.')}</Text>
        </Card>
      )}

      <SimpleGrid columns={{ base: 2, md: 3, xl: 6 }} spacing={4} mb={4}>
        <StatCard title={tr('Tổng số căn hộ', 'Apartments')} value={data?.apartments?.total} unit={tr('căn hộ', 'units')}
          note={tr(`${data?.apartments?.occupied ?? 0} căn đang có người ở`, `${data?.apartments?.occupied ?? 0} occupied`)}
          icon={MdApartment} to="/admin/apartment" />
        <StatCard title={tr('Tổng số cư dân', 'Residents')} value={residentTotal} unit={tr('cư dân', 'people')}
          note={tr('Thường trú, tạm trú, tạm vắng', 'Permanent, temporary, away')} icon={MdPeopleOutline} to="/admin/residents" />
        <StatCard title={tr('Yêu cầu chờ xử lý', 'Pending requests')} value={pending} unit={tr('yêu cầu', 'requests')}
          note={tr('Phản ánh, góp ý mới gửi', 'Newly submitted')} icon={MdHourglassEmpty} to="/admin/complaint" highlight={pending > 0} />
        <StatCard title={tr('Yêu cầu đang xử lý', 'In progress')} value={inProgress} unit={tr('yêu cầu', 'requests')}
          note={tr('Đang được giải quyết', 'Being handled')} icon={MdAssignment} to="/admin/complaint" />
        <StatCard title={tr('Tổng phí chưa thu', 'Outstanding fees')} value={data ? toMillions(data.fees.unpaidTotal) : null}
          unit={tr('triệu VNĐ', 'million VND')}
          note={tr(`${data?.fees?.unpaidApartments ?? 0} căn hộ chưa thanh toán`, `${data?.fees?.unpaidApartments ?? 0} apartments unpaid`)}
          icon={MdOutlineAttachMoney} to="/admin/bill" />
        <StatCard title={tr('Tỷ lệ thu phí', 'Collection rate')} value={formatRate(data?.fees?.collectionRate) ?? '—'}
          note={tr(`Khoản thu lập trong tháng ${currentMonth}`, `Bills issued in ${currentMonth}`)} icon={MdPercent} to="/admin/bill" />
      </SimpleGrid>

      <Card mb={4}>
        <Flex justify="space-between" align={{ base: 'flex-start', md: 'center' }} direction={{ base: 'column', md: 'row' }} gap={3} p={5} pb={3}>
          <Box>
            <Text fontWeight="700" color={text}>{tr('Quản lý yêu cầu cư dân', 'Resident requests')}</Text>
            <Text fontSize="sm" color={muted}>
              {tr('Phản ánh, góp ý của cư dân. Nhấn vào yêu cầu để xem chi tiết và cập nhật xử lý.',
                'Complaints and feedback from residents. Open one to view and update it.')}
            </Text>
          </Box>
          <ButtonGroup size="sm" isAttached variant="outline">
            {[['latest', tr('Mới nhất', 'Latest')], ['open', tr('Chưa xử lý', 'Open')], ['done', tr('Đã hoàn thành', 'Done')]].map(([key, label]) => (
              <Button key={key} onClick={() => setTab(key)} bg={tab === key ? cardBg : 'transparent'}
                fontWeight={tab === key ? '700' : '400'} borderColor={border}>
                {label}
              </Button>
            ))}
          </ButtonGroup>
        </Flex>
        <Box overflowX="auto" px={5}>
          <Table size="sm">
            <Thead bg={headBg}>
              <Tr>
                <Th>{tr('Người gửi', 'From')}</Th>
                <Th>{tr('Căn hộ', 'Apartment')}</Th>
                <Th>{tr('Loại yêu cầu', 'Type')}</Th>
                <Th>{tr('Ngày gửi', 'Sent')}</Th>
                <Th>{tr('Trạng thái', 'Status')}</Th>
                <Th />
              </Tr>
            </Thead>
            <Tbody>
              {data && complaints.length === 0 && (
                <Tr><Td colSpan={6} textAlign="center" py={6} color={muted}>{tr('Không có yêu cầu nào', 'No requests')}</Td></Tr>
              )}
              {complaints.map((c) => {
                const s = complaintStatusView(c.status, tr);
                const open = c.status === 'PENDING' || c.status === 'IN_PROGRESS';
                return (
                  <Tr key={c.id} _hover={{ bg: headBg }}>
                    <Td color={text} fontWeight="500">{c.residentName || '—'}</Td>
                    <Td color={text}>{c.apartmentNumber || '—'}</Td>
                    <Td color={text}>{complaintTypeLabel(c.type, tr)}</Td>
                    <Td color={text}>{formatDate(c.createdAt)}</Td>
                    <Td><Badge colorScheme={s.color} variant="subtle" borderRadius="md" px={2}>{s.label}</Badge></Td>
                    <Td textAlign="right">
                      <Button size="xs" variant="outline" onClick={() => navigate('/admin/complaint')}>
                        {open ? tr('Xử lý', 'Handle') : tr('Xem', 'View')}
                      </Button>
                    </Td>
                  </Tr>
                );
              })}
            </Tbody>
          </Table>
        </Box>
        <Flex gap={2} p={5} pt={4} borderTop="1px solid" borderColor={border} mt={3}>
          <Button size="sm" variant="outline" onClick={() => navigate('/admin/complaint')}>{tr('Tất cả phản ánh', 'All complaints')}</Button>
          <Button size="sm" variant="outline" onClick={() => navigate('/admin/accounts')}>{tr('Tài khoản chờ duyệt', 'Accounts to approve')}</Button>
        </Flex>
      </Card>

      <Grid templateColumns={{ base: '1fr', xl: 'minmax(0, 13fr) minmax(0, 7fr)' }} gap={4} mb={4}>
        <GridItem>
          <Card h="100%" display="flex" flexDirection="column">
            <Box p={5} pb={0} flex="1">
              <Text fontWeight="700" color={text}>{tr('Thống kê thu phí theo tháng', 'Monthly fee collection')}</Text>
              <Text fontSize="sm" color={muted}>{tr('Đơn vị: triệu VNĐ, theo tháng lập khoản thu', 'Million VND, by billing month')}</Text>
              <Skeleton isLoaded={!!data || error}>
                <Chart type="bar" height={280} options={barOptions} series={barSeries} />
              </Skeleton>
            </Box>
            <CardFooter label={tr('Tổng quan thu phí', 'Fee overview')} to="/admin/bill" />
          </Card>
        </GridItem>
        <GridItem>
          <Card h="100%" display="flex" flexDirection="column">
            <Box p={5} flex="1" display="flex" flexDirection="column">
              <Text fontWeight="700" color={text}>{tr('Thống kê cư dân', 'Residents')}</Text>
              <Text fontSize="sm" color={muted}>{tr('Theo tình trạng cư trú hiện tại', 'By residence status')}</Text>
              <Flex flex="1" align="center" justify="center" gap={4} mt={3} direction={{ base: 'column', md: 'row' }}>
                <Box w="160px" mx="-4px" flexShrink={0} display="flex" justifyContent="center">
                  {data && <Chart type="donut" width={200} height={210} options={donutOptions} series={donutSeries} />}
                </Box>
                <Box flex={{ base: 'none', md: '1' }} w="100%">
                  {statusKeys.map((k, i) => {
                    const n = byStatus[k] || 0;
                    const pct = residentTotal ? ((n / residentTotal) * 100).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) : '0';
                    return (
                      <Flex key={k} justify="space-between" align="center" py={2} fontSize="sm">
                        <Flex align="center" gap={2}>
                          <Box w="8px" h="8px" flexShrink={0} borderRadius="full" bg={DONUT_COLORS[i]} />
                          <Text color={text} whiteSpace="nowrap">{residentStatusLabel(k, tr)}</Text>
                        </Flex>
                        <Text color={text} fontWeight="600" ml={2} whiteSpace="nowrap">{n} <Text as="span" color={muted} fontWeight="400" fontSize="xs">({pct}%)</Text></Text>
                      </Flex>
                    );
                  })}
                </Box>
              </Flex>
            </Box>
            <CardFooter label={tr('Danh sách cư dân', 'Resident list')} to="/admin/residents" />
          </Card>
        </GridItem>
      </Grid>

      <Grid templateColumns={{ base: '1fr', xl: 'minmax(0, 13fr) minmax(0, 7fr)' }} gap={4}>
        <GridItem>
          <Card h="100%" display="flex" flexDirection="column">
            <Flex p={5} pb={2} justify="space-between">
              <Box>
                <Text fontWeight="700" color={text}>{tr('Thông báo mới nhất', 'Latest notices')}</Text>
                <Text fontSize="sm" color={muted}>{tr('Các đợt thông báo đã gửi cho cư dân', 'Notices sent to residents')}</Text>
              </Box>
              <Icon as={MdNotificationsNone} color="brand.500" boxSize={5} />
            </Flex>
            <Box px={5} flex="1">
              {data && notifications.length === 0 && <Text color={muted} fontSize="sm" py={4}>{tr('Chưa gửi thông báo nào', 'No notices yet')}</Text>}
              {notifications.map((n) => (
                <Flex key={n.id} as="button" w="100%" textAlign="left" align="center" gap={3} py={3}
                  borderBottom="1px solid" borderColor={border} _last={{ borderBottom: 'none' }}
                  onClick={() => navigate('/admin/notifications')}>
                  <Flex w="32px" h="32px" borderRadius="8px" bg={iconBg} align="center" justify="center" flexShrink={0}>
                    <Icon as={MdNotificationsNone} color="brand.500" />
                  </Flex>
                  <Box flex="1" minW={0}>
                    <Text fontSize="sm" color={text} noOfLines={1}>{n.message}</Text>
                    <Text fontSize="xs" color={muted}>
                      {formatDateTime(n.createdAt)} · {tr(`Đã gửi ${n.recipients} cư dân`, `Sent to ${n.recipients}`)}
                    </Text>
                  </Box>
                  <Icon as={MdChevronRight} color={muted} />
                </Flex>
              ))}
            </Box>
            <CardFooter label={tr('Trung tâm thông báo', 'Notification center')} to="/admin/notifications" />
          </Card>
        </GridItem>
        <GridItem>
          <Card h="100%" p={5}>
            <Flex justify="space-between" mb={3}>
              <Box>
                <Text fontWeight="700" color={text}>{tr('Lịch hoạt động & công việc', 'Activities & tasks')}</Text>
                <Text fontSize="sm" color={muted}>{tr('Bảo trì, sự kiện sắp diễn ra và việc cần Ban quản lý xử lý', 'Maintenance, events and tasks')}</Text>
              </Box>
              <Icon as={MdCalendarMonth} color="brand.500" boxSize={5} />
            </Flex>

            <Text fontSize="xs" fontWeight="700" color={muted} letterSpacing="wider" mt={2} mb={2}>
              {tr('NHỮNG CÔNG VIỆC CẦN XỬ LÝ', 'TASKS')}
            </Text>
            <Flex as="button" w="100%" align="center" gap={3} py={2} onClick={() => navigate('/admin/complaint')}>
              <Flex w="32px" h="32px" borderRadius="8px" bg="orange.50" align="center" justify="center"><Icon as={MdChecklist} color="orange.500" /></Flex>
              <Text flex="1" textAlign="left" fontSize="sm" color={text}>{tr('Góp ý, phản ánh mới chưa tiếp nhận', 'New complaints to pick up')}</Text>
              <Badge colorScheme={pending ? 'orange' : 'gray'}>{pending}</Badge>
            </Flex>
            <Flex as="button" w="100%" align="center" gap={3} py={2} onClick={() => navigate('/admin/bill')}>
              <Flex w="32px" h="32px" borderRadius="8px" bg="orange.50" align="center" justify="center"><Icon as={MdOutlineAttachMoney} color="orange.500" /></Flex>
              <Text flex="1" textAlign="left" fontSize="sm" color={text}>{tr('Căn hộ còn khoản thu chưa thanh toán', 'Apartments with unpaid bills')}</Text>
              <Badge colorScheme={data?.fees?.unpaidApartments ? 'orange' : 'gray'}>{data?.fees?.unpaidApartments ?? 0}</Badge>
            </Flex>

            <Text fontSize="xs" fontWeight="700" color={muted} letterSpacing="wider" mt={4} mb={2}>{tr('LỊCH BẢO TRÌ', 'MAINTENANCE')}</Text>
            {maintenance.length === 0 && <Text fontSize="sm" color={muted}>{tr('Không có lịch bảo trì trong các thông báo gần đây', 'No recent maintenance notices')}</Text>}
            {maintenance.map((n) => (
              <Flex key={n.id} as="button" w="100%" align="center" gap={3} py={2} onClick={() => navigate('/admin/notifications')}>
                <Flex w="32px" h="32px" borderRadius="8px" bg={iconBg} align="center" justify="center"><Icon as={MdBuild} color="brand.500" /></Flex>
                <Box flex="1" minW={0} textAlign="left">
                  <Text fontSize="sm" color={text} noOfLines={1}>{n.message}</Text>
                  <Text fontSize="xs" color={muted}>{tr('Thông báo ngày', 'Announced')} {formatDate(n.createdAt)}</Text>
                </Box>
                <Icon as={MdChevronRight} color={muted} />
              </Flex>
            ))}

            <Text fontSize="xs" fontWeight="700" color={muted} letterSpacing="wider" mt={4} mb={2}>{tr('SỰ KIỆN SẮP DIỄN RA', 'UPCOMING EVENTS')}</Text>
            {data && (data.events || []).length === 0 && <Text fontSize="sm" color={muted}>{tr('Không có đợt vận động nào đang mở', 'No open campaigns')}</Text>}
            {(data?.events || []).map((e) => (
              <Flex key={e.id} as="button" w="100%" align="center" gap={3} py={2} onClick={() => navigate('/admin/contributions')}>
                <Flex w="32px" h="32px" borderRadius="8px" bg={iconBg} align="center" justify="center"><Icon as={MdHandshake} color="brand.500" /></Flex>
                <Box flex="1" minW={0} textAlign="left">
                  <Text fontSize="sm" color={text} noOfLines={1}>{e.title}</Text>
                  <Text fontSize="xs" color={muted}>{tr('Đợt vận động', 'Campaign')} · {formatDate(e.startDate)} – {formatDate(e.endDate)}</Text>
                </Box>
                <Icon as={MdChevronRight} color={muted} />
              </Flex>
            ))}
          </Card>
        </GridItem>
      </Grid>
    </Box>
  );
};

export default AdminDashboard;
