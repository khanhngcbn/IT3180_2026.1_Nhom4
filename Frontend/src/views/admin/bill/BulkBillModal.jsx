import React, { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  Flex,
  FormControl,
  FormLabel,
  Input,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Text,
  useColorModeValue,
  useToast,
} from '@chakra-ui/react';
import { WarningIcon } from '@chakra-ui/icons';
import Select from 'components/select/Select';
import api from 'services/apiConfig';
import { useLanguage } from 'contexts/LanguageContext';
import { formatMoney, todayVn } from 'utils/vnFormat';
import {
  addDaysIso,
  bulkBillError,
  bulkBillPayload,
  bulkBillResult,
  bulkBillSummary,
  feeDescription,
  feeLabel,
  nextMonth,
} from 'utils/bulkBills';

const FEES = ['SERVICE', 'MANAGEMENT', 'OTHER'];

const FIELD = { variant: 'auth', fontSize: 'sm', fontWeight: '500', size: 'lg', mb: '24px' };

const emptyForm = () => ({
  fee: 'SERVICE',
  period: todayVn().slice(0, 7),
  dueDate: addDaysIso(todayVn(), 10),
  otherName: '',
  otherAmount: '',
  includeVacant: false,
});

const Field = ({ id, label, required = true, children }) => {
  const textColor = useColorModeValue('secondaryGray.900', 'white');
  const starColor = useColorModeValue('brand.500', 'brand.400');
  return (
    <FormControl id={id}>
      <FormLabel display="flex" ms="4px" fontSize="sm" fontWeight="500" color={textColor} mb="8px">
        {label}{required && <Text color={starColor}>*</Text>}
      </FormLabel>
      {children}
    </FormControl>
  );
};

/** Tạo một loại phí cho tất cả căn hộ, cùng bố cục với hộp thoại Tạo khoản thu. */
const BulkBillModal = ({ isOpen, onClose, onCreated }) => {
  const { tr } = useLanguage();
  const toast = useToast();
  const muted = useColorModeValue('gray.600', 'gray.400');
  const [form, setForm] = useState(emptyForm);
  const [prices, setPrices] = useState(null);
  const [plan, setPlan] = useState(null);
  const [previewError, setPreviewError] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isOther = form.fee === 'OTHER';
  const invalid = bulkBillError(form, tr);
  // Đổi hạn thanh toán không làm thay đổi số khoản và tổng tiền
  const previewKey = useMemo(
    () => (!isOpen || invalid ? null : JSON.stringify({ ...bulkBillPayload(form), dueDate: null })),
    [isOpen, form, invalid]
  );

  const messageOf = (e) => e.response?.data?.message || tr('Không kết nối được máy chủ', 'Could not reach the server');

  useEffect(() => {
    if (!isOpen) return;
    setForm(emptyForm());
    setError(null);
    api.get('/fee-units').then((res) => setPrices(res.data)).catch(() => setPrices(null));
  }, [isOpen]);

  useEffect(() => {
    setPlan(null);
    setPreviewError(null);
    setIsLoading(Boolean(previewKey));
    if (!previewKey) return undefined;
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const res = await api.post('/admin/bulk-bills/preview', JSON.parse(previewKey));
        if (current) setPlan(res.data);
      } catch (e) {
        if (current) setPreviewError(messageOf(e));
      } finally {
        if (current) setIsLoading(false);
      }
    }, 300);
    return () => {
      current = false;
      clearTimeout(timer);
    };
    // messageOf đổi theo ngôn ngữ, không cần gọi lại máy chủ
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewKey]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setError(null);
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async () => {
    const problem = bulkBillError(form, tr, todayVn());
    setError(problem);
    if (problem) return;
    setIsSubmitting(true);
    try {
      const res = await api.post('/admin/bulk-bills', bulkBillPayload(form));
      toast({ ...bulkBillResult(res.data, tr), duration: 6000, isClosable: true });
      onCreated();
      onClose();
    } catch (e) {
      const data = e.response?.data;
      setError(data?.skipped ? bulkBillResult(data, tr).description : messageOf(e));
    } finally {
      setIsSubmitting(false);
    }
  };

  const price = form.fee === 'SERVICE' ? prices?.serviceFeePerM2 : prices?.managementFeePerM2;
  const shownError = error || previewError;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="5xl">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>{tr('Tạo khoản thu cho tất cả căn hộ', 'Create Bills for All Apartments')}</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <Flex direction={{ base: 'column', md: 'row' }} w="100%" gap={{ base: '0px', md: '20px' }}>
            <Box flex="1">
              <Field id="bulk-target" label={tr('Căn hộ', 'Apartments')}>
                <Select
                  {...FIELD}
                  name="includeVacant"
                  value={String(form.includeVacant)}
                  onChange={(e) => handleChange({ target: { name: 'includeVacant', value: e.target.value === 'true' } })}
                >
                  <option value="false">{tr('Tất cả căn hộ đang có người ở', 'All occupied apartments')}</option>
                  <option value="true">{tr('Tất cả căn hộ, kể cả căn trống', 'All apartments, including vacant ones')}</option>
                </Select>
              </Field>
              <Field id="bulk-fee" label={tr('Loại khoản thu', 'Bill Type')}>
                <Select {...FIELD} name="fee" value={form.fee} onChange={handleChange}>
                  {FEES.map((fee) => <option key={fee} value={fee}>{feeLabel(fee, tr)}</option>)}
                </Select>
              </Field>
              <Field id="bulk-due" label={tr('Hạn thanh toán', 'Due Date')}>
                <Input
                  {...FIELD}
                  type="date"
                  name="dueDate"
                  min={addDaysIso(todayVn(), 1)}
                  value={form.dueDate}
                  onChange={handleChange}
                />
              </Field>
            </Box>

            <Box flex="1">
              <Field id="bulk-description" label={tr('Mô tả', 'Description')} required={isOther}>
                {isOther ? (
                  <Input
                    {...FIELD}
                    name="otherName"
                    maxLength={100}
                    placeholder={tr('VD: Phí sửa thang máy', 'e.g., Elevator repair')}
                    value={form.otherName}
                    onChange={handleChange}
                  />
                ) : (
                  <Input {...FIELD} value={feeDescription(form, tr)} isReadOnly />
                )}
              </Field>
              <Field id="bulk-amount" label={tr('Số tiền mỗi căn hộ (VNĐ)', 'Amount per apartment (VND)')} required={isOther}>
                {isOther ? (
                  <Input
                    {...FIELD}
                    type="number"
                    min={1}
                    name="otherAmount"
                    placeholder={tr('VD: 150000', 'e.g., 150000')}
                    value={form.otherAmount}
                    onChange={handleChange}
                  />
                ) : (
                  <Input
                    {...FIELD}
                    value={price === undefined || price === null
                      ? tr('Diện tích × đơn giá', 'Area × unit price')
                      : tr(`Diện tích × ${formatMoney(price)}đ/m²`, `Area × ${formatMoney(price)} VND/m²`)}
                    isReadOnly
                  />
                )}
              </Field>
              {!isOther && (
                <Field id="bulk-period" label={tr('Tháng thu', 'Billing month')}>
                  <Input
                    {...FIELD}
                    type="month"
                    name="period"
                    max={nextMonth(todayVn())}
                    value={form.period}
                    onChange={handleChange}
                  />
                </Field>
              )}
              {shownError && (
                <Text ms="4px" mb="8px" fontSize="sm" fontWeight="bold" color="red.500" display="flex" alignItems="center">
                  <WarningIcon boxSize={4} color="red.500" mr={2} />{shownError}
                </Text>
              )}
            </Box>
          </Flex>
          <Text ms="4px" minH="21px" fontSize="sm" color={muted}>
            {isLoading ? tr('Đang tính...', 'Calculating...') : plan && bulkBillSummary(plan, tr)}
          </Text>
        </ModalBody>
        <ModalFooter>
          <Button
            variant="darkBrand"
            color="white"
            fontSize="sm"
            fontWeight="500"
            borderRadius="10px"
            px="15px"
            py="5px"
            onClick={handleSave}
            isLoading={isSubmitting}
            isDisabled={isLoading || plan?.bills.length === 0}
          >
            {tr('Lưu', 'Save')}
          </Button>
          <Button
            variant="whiteBrand"
            color="dark"
            fontSize="sm"
            fontWeight="500"
            borderRadius="10px"
            px="15px"
            py="5px"
            onClick={onClose}
          >
            {tr('Đóng', 'Close')}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default BulkBillModal;
