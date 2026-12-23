import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  Box,
  Button,
  Card,
  Checkbox,
  Flex,
  FormControl,
  FormHelperText,
  FormLabel,
  Input,
  InputGroup,
  InputRightAddon,
  NumberInput,
  NumberInputField,
  SimpleGrid,
  Spinner,
  Table,
  TableContainer,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
  useColorModeValue,
} from '@chakra-ui/react';
import api from 'services/apiConfig';
import { MdSave } from 'react-icons/md';
import { useLanguage } from 'contexts/LanguageContext';
import { formatMoney, todayVn } from 'utils/vnFormat';
import {
  addDaysIso,
  bulkBillError,
  bulkBillPayload,
  bulkBillResult,
  feeLabel,
  nextMonth,
  rowsByApartment,
  skipReason,
} from 'utils/bulkBills';

const FEES = ['SERVICE', 'MANAGEMENT', 'OTHER'];

const BulkBillCreation = () => {
  const { tr } = useLanguage();
  const textColor = useColorModeValue('secondaryGray.900', 'white');
  const muted = useColorModeValue('gray.600', 'gray.400');
  const headBg = useColorModeValue('gray.50', 'navy.700');

  const [form, setForm] = useState({
    fees: ['SERVICE', 'MANAGEMENT'],
    period: todayVn().slice(0, 7),
    dueDate: addDaysIso(todayVn(), 10),
    otherName: '',
    otherAmount: '',
    includeVacant: false,
  });
  const [prices, setPrices] = useState(null);
  const [plan, setPlan] = useState(null);
  const [previewError, setPreviewError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  // Tăng sau mỗi lần tạo để bảng xem trước tính lại theo dữ liệu mới
  const [version, setVersion] = useState(0);

  const set = (changes) => setForm((prev) => ({ ...prev, ...changes }));
  const toggleFee = (fee) => set({
    fees: form.fees.includes(fee) ? form.fees.filter((f) => f !== fee) : [...form.fees, fee],
  });

  const formError = bulkBillError(form, tr);
  // Đổi hạn thanh toán không làm thay đổi bảng xem trước
  const previewKey = useMemo(
    () => (formError ? null : JSON.stringify({ ...bulkBillPayload(form), dueDate: null })),
    [form, formError]
  );

  useEffect(() => {
    api.get('/fee-units').then((res) => setPrices(res.data)).catch(() => setPrices(null));
  }, []);

  const messageOf = useCallback(
    (error) => error.response?.data?.message || tr('Không kết nối được máy chủ', 'Could not reach the server'),
    [tr]
  );

  useEffect(() => {
    if (!previewKey) {
      setPlan(null);
      setPreviewError(null);
      setIsLoading(false);
      return undefined;
    }
    let current = true;
    setIsLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await api.post('/admin/bulk-bills/preview', JSON.parse(previewKey));
        if (current) {
          setPlan(res.data);
          setPreviewError(null);
        }
      } catch (error) {
        if (current) {
          setPlan(null);
          setPreviewError(messageOf(error));
        }
      } finally {
        if (current) setIsLoading(false);
      }
    }, 400);
    return () => {
      current = false;
      clearTimeout(timer);
    };
    // messageOf đổi theo ngôn ngữ, không cần gọi lại máy chủ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewKey, version]);

  const handleCreate = async () => {
    const invalid = bulkBillError(form, tr, todayVn());
    if (invalid) {
      setResult({ status: 'error', title: tr('Chưa tạo khoản thu', 'No bills created'), summary: invalid });
      return;
    }
    setIsSubmitting(true);
    setResult(null);
    try {
      const res = await api.post('/admin/bulk-bills', bulkBillPayload(form));
      setResult(bulkBillResult(res.data, tr));
    } catch (error) {
      const data = error.response?.data;
      setResult(data?.skipped
        ? bulkBillResult(data, tr)
        : { status: 'error', title: tr('Chưa tạo khoản thu', 'No bills created'), summary: messageOf(error) });
    } finally {
      setIsSubmitting(false);
      setVersion((v) => v + 1);
    }
  };

  const rows = useMemo(() => rowsByApartment(plan), [plan]);
  const shownFees = FEES.filter((fee) => form.fees.includes(fee));
  const count = plan?.bills.length || 0;
  const perM2 = (value) => (value === undefined || value === null
    ? tr('Diện tích × đơn giá', 'Area × unit price')
    : tr(`Diện tích × ${formatMoney(value)}đ/m²`, `Area × ${formatMoney(value)} VND/m²`));
  const hints = {
    SERVICE: perM2(prices?.serviceFeePerM2),
    MANAGEMENT: perM2(prices?.managementFeePerM2),
    OTHER: tr('Cùng một số tiền cho mọi căn hộ', 'The same amount for every apartment'),
  };

  return (
    <Box pt={{ base: '130px', md: '90px' }}>
      {result && (
        <Alert status={result.status} mb={4} alignItems='flex-start' borderRadius='md'>
          <AlertIcon />
          <Box>
            <AlertTitle>{result.title}</AlertTitle>
            <AlertDescription>{result.summary}</AlertDescription>
          </Box>
        </Alert>
      )}

      <Card mb='20px' p='20px'>
        <Text color={textColor} fontSize='xl' fontWeight='600' mb='16px'>{tr('Loại phí', 'Fees')}</Text>
        <SimpleGrid columns={{ base: 1, md: 3 }} spacing='20px' mb='20px'>
          {FEES.map((fee) => (
            <Checkbox key={fee} isChecked={form.fees.includes(fee)} onChange={() => toggleFee(fee)} alignItems='flex-start'>
              <Text color={textColor} fontWeight='600' lineHeight='1.2'>{feeLabel(fee, tr)}</Text>
              <Text color={muted} fontSize='sm'>{hints[fee]}</Text>
            </Checkbox>
          ))}
        </SimpleGrid>

        {form.fees.includes('OTHER') && (
          <SimpleGrid columns={{ base: 1, md: 2 }} spacing='20px' mb='20px'>
            <FormControl isRequired>
              <FormLabel>{tr('Tên phí khác', 'Other fee name')}</FormLabel>
              <Input
                name='otherName'
                maxLength={100}
                placeholder={tr('VD: Phí sửa thang máy', 'E.g. Elevator repair')}
                value={form.otherName}
                onChange={(e) => set({ otherName: e.target.value })}
              />
            </FormControl>
            <FormControl isRequired>
              <FormLabel>{tr('Số tiền mỗi căn hộ', 'Amount per apartment')}</FormLabel>
              <InputGroup>
                <NumberInput min={0} w='100%' value={form.otherAmount} onChange={(value) => set({ otherAmount: value })}>
                  <NumberInputField name='otherAmount' borderRightRadius={0} />
                </NumberInput>
                <InputRightAddon>VND</InputRightAddon>
              </InputGroup>
            </FormControl>
          </SimpleGrid>
        )}

        <SimpleGrid columns={{ base: 1, md: 2 }} spacing='20px' mb='16px'>
          <FormControl>
            <FormLabel>{tr('Tháng thu', 'Billing month')}</FormLabel>
            <Input
              type='month'
              name='period'
              max={nextMonth(todayVn())}
              value={form.period}
              onChange={(e) => set({ period: e.target.value })}
            />
            <FormHelperText>
              {tr('Dùng cho phí dịch vụ và phí quản lý, mỗi căn một khoản mỗi tháng.',
                'Used for service and management fees, one bill per apartment per month.')}
            </FormHelperText>
          </FormControl>
          <FormControl isRequired>
            <FormLabel>{tr('Hạn thanh toán', 'Due date')}</FormLabel>
            <Input
              type='date'
              name='dueDate'
              min={addDaysIso(todayVn(), 1)}
              value={form.dueDate}
              onChange={(e) => set({ dueDate: e.target.value })}
            />
          </FormControl>
        </SimpleGrid>
        <Checkbox isChecked={form.includeVacant} onChange={(e) => set({ includeVacant: e.target.checked })}>
          {tr('Tính cả căn hộ đang trống', 'Include vacant apartments')}
        </Checkbox>
      </Card>

      <Card p='20px'>
        <Flex justify='space-between' align='center' mb='16px' gap={3} wrap='wrap'>
          <Box>
            <Text color={textColor} fontSize='xl' fontWeight='600'>{tr('Xem trước', 'Preview')}</Text>
            <Text color={muted} fontSize='sm'>
              {plan && tr(
                `${plan.apartmentCount} căn hộ, sẽ tạo ${count} khoản, tổng ${formatMoney(plan.totalAmount)}đ`,
                `${plan.apartmentCount} apartments, ${count} bills to create, ${formatMoney(plan.totalAmount)} VND in total`
              )}
            </Text>
          </Box>
          <Button
            leftIcon={<MdSave />}
            variant='brand'
            onClick={handleCreate}
            isLoading={isSubmitting}
            isDisabled={isLoading || count === 0}
          >
            {tr(`Tạo ${count} khoản thu`, `Create ${count} bills`)}
          </Button>
        </Flex>

        {(formError || previewError) && <Text color='orange.500'>{formError || previewError}</Text>}
        {isLoading && !plan && <Flex justify='center' py={8}><Spinner color='brand.500' /></Flex>}
        {plan && (
          <TableContainer maxH='520px' overflowY='auto' opacity={isLoading ? 0.5 : 1}>
            <Table size='sm'>
              <Thead bg={headBg} position='sticky' top={0} zIndex={1}>
                <Tr>
                  <Th>{tr('Căn hộ', 'Apartment')}</Th>
                  <Th isNumeric>{tr('Diện tích (m²)', 'Area (m²)')}</Th>
                  {shownFees.map((fee) => <Th key={fee} isNumeric>{feeLabel(fee, tr)}</Th>)}
                  <Th isNumeric>{tr('Tổng', 'Total')}</Th>
                </Tr>
              </Thead>
              <Tbody>
                {rows.length === 0 && (
                  <Tr><Td colSpan={shownFees.length + 3} textAlign='center' py={6} color={muted}>
                    {tr('Không có căn hộ nào', 'No apartments')}
                  </Td></Tr>
                )}
                {rows.map((row) => (
                  <Tr key={row.apartmentNumber}>
                    <Td fontWeight='600' color={textColor}>{row.apartmentNumber}</Td>
                    <Td isNumeric>{row.area ?? '—'}</Td>
                    {shownFees.map((fee) => (
                      <Td key={fee} isNumeric whiteSpace='normal'>
                        {row.skipped[fee]
                          ? <Text color='orange.500' fontSize='xs'>{skipReason(row.skipped[fee], tr)}</Text>
                          : row.amounts[fee] !== undefined && formatMoney(row.amounts[fee])}
                      </Td>
                    ))}
                    <Td isNumeric fontWeight='600' color={textColor}>{formatMoney(row.total)}</Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </TableContainer>
        )}
      </Card>
    </Box>
  );
};

export default BulkBillCreation;
