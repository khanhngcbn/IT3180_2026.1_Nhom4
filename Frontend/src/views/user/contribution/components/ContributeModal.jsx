import React, { useState, useEffect } from 'react';
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  Button,
  FormControl,
  FormLabel,
  Input,
  InputGroup,
  InputRightAddon,
  Text,
  Flex,
  Divider,
  useToast,
  Box,
  Alert,
  AlertIcon,
  Select,
  useColorModeValue,
} from '@chakra-ui/react';

import {
  getContributeFormData,
  contributeToContribution,
} from 'views/admin/contributions/services/contributionService';
import { useLanguage } from 'contexts/LanguageContext';

const ContributeModal = ({ isOpen, onClose, contribution, onRefresh }) => {
  const { tr, language } = useLanguage();
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [contributionFormData, setContributionFormData] = useState(null);
  const [error, setError] = useState(null);
  const [invoice, setInvoice] = useState(null);
  const [formValues, setFormValues] = useState({
    amount: '',
    apartmentNumber: '',
  });
  const toast = useToast();
  const infoBg = useColorModeValue('gray.50', 'navy.700');

  useEffect(() => {
    if (isOpen && contribution) {
      fetchContributeFormData();
    }
  }, [isOpen, contribution]);

  const fetchContributeFormData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await getContributeFormData(contribution.id);
      setContributionFormData(data);

      // If there's just one apartment, select it by default
      if (data.apartments && data.apartments.length === 1) {
        setFormValues({
          ...formValues,
          apartmentNumber: data.apartments[0].apartmentNumber
        });
      }
    } catch (error) {
      console.error('Error fetching form data:', error);
      const noAptMsg = tr(
        'Không tìm thấy căn hộ. Bạn cần thuộc ít nhất một căn hộ để đóng góp.',
        'No apartment found. You need to be associated with at least one apartment to contribute.'
      );
      const fallbackMsg = tr(
        'Không thể tải dữ liệu biểu mẫu, vui lòng thử lại sau.',
        'Failed to load form data, please try again later.'
      );
      if (error.response && error.response.data) {
        // Handle specific errors from backend
        if (error.response.data === "Không tìm thấy thông tin căn hộ" || error.response.data === "No apartment information found") {
          setError(noAptMsg);
        } else {
          setError(error.response.data || fallbackMsg);
        }
      } else {
        setError(fallbackMsg);
      }

      toast({
        title: tr('Lỗi', 'Error'),
        description: error.response?.data === "Không tìm thấy thông tin căn hộ" || error.response?.data === "No apartment information found"
          ? noAptMsg
          : error.response?.data || fallbackMsg,
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormValues({
      ...formValues,
      [name]: value
    });
  };

  const handleSubmit = async () => {
    // Validate
    if (!formValues.amount || formValues.amount <= 0) {
      toast({
        title: tr('Lỗi', 'Error'),
        description: tr('Vui lòng nhập số tiền đóng góp hợp lệ', 'Please enter a valid contribution amount'),
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    if (!formValues.apartmentNumber && contributionFormData?.apartments?.length > 0) {
      toast({
        title: tr('Lỗi', 'Error'),
        description: tr('Vui lòng chọn căn hộ', 'Please select an apartment'),
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        contributionId: contribution.id,
        amount: Number(formValues.amount),
        apartmentNumber: formValues.apartmentNumber,
      };

      const response = await contributeToContribution(payload);
      setInvoice({
        id: response,
        contributionName: contribution.title || contribution.name,
        amount: Number(formValues.amount),
        createdDate: new Date(),
        transferContent: `CONTRIBUTION_${response}`
      });

      toast({
        title: tr('Thành công', 'Success'),
        description: tr('Đóng góp của bạn đã được ghi nhận thành công!', 'Your contribution was successful!'),
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
    } catch (error) {
      toast({
        title: tr('Lỗi', 'Error'),
        description: error.response?.data || tr('Không thể xử lý đóng góp, vui lòng thử lại sau.', 'Failed to process contribution, please try again later.'),
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setFormValues({
      amount: '',
      apartmentNumber: '',
    });
    setError(null);
    onClose();
    if (invoice) {
      onRefresh();
    }
  };

  const formatMoney = (amount) => {
    return amount.toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US') + ' USD';
  };

  // Format date
  const formatDate = (dateString) => {
    if (!dateString) return tr('Không giới hạn', 'Unlimited');
    return new Date(dateString).toLocaleDateString(language === 'vi' ? 'vi-VN' : 'en-US');
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="lg">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>
          {invoice
            ? tr('Biên lai đóng góp', 'Contribution Receipt')
            : tr(`Đóng góp: ${contribution?.title || contribution?.name}`, `Contribute: ${contribution?.title || contribution?.name}`)}
        </ModalHeader>
        <ModalCloseButton />
        <ModalBody pb={6}>
          {error && (
            <Alert status="error" mb={4}>
              <AlertIcon />
              {error}
            </Alert>
          )}

          {invoice ? (
            <Box>
              <Alert status="success" mb={4}>
                <AlertIcon />
                {tr(
                  'Đóng góp thành công! Vui lòng thanh toán theo thông tin bên dưới.',
                  'Contribution successful! Please make payment using the information below.'
                )}
              </Alert>

              <Flex direction="column" gap={3}>
                <Flex justify="space-between">
                  <Text fontWeight="bold">{tr('Mã hóa đơn:', 'Invoice ID:')}</Text>
                  <Text>{invoice.id}</Text>
                </Flex>
                <Flex justify="space-between">
                  <Text fontWeight="bold">{tr('Khoản đóng góp:', 'Contribution:')}</Text>
                  <Text>{invoice.contributionName}</Text>
                </Flex>
                <Flex justify="space-between">
                  <Text fontWeight="bold">{tr('Số tiền:', 'Amount:')}</Text>
                  <Text>{formatMoney(invoice.amount)}</Text>
                </Flex>
                <Flex justify="space-between">
                  <Text fontWeight="bold">{tr('Ngày tạo:', 'Created:')}</Text>
                  <Text>{formatDate(invoice.createdDate)}</Text>
                </Flex>
                <Flex justify="space-between">
                  <Text fontWeight="bold">{tr('Trạng thái:', 'Status:')}</Text>
                  <Text color="orange.500">{tr('Chờ thanh toán', 'Pending Payment')}</Text>
                </Flex>

                <Divider my={2} />

                <Text fontWeight="bold" mb={2}>{tr('Thông tin thanh toán:', 'Payment Information:')}</Text>
                <Box bg={infoBg} p={3} borderRadius="md">
                  <Text>{tr('Ngân hàng:', 'Bank:')} {invoice.bankInfo?.bankName || 'Vietcombank'}</Text>
                  <Text>{tr('Số tài khoản:', 'Account Number:')} {invoice.bankInfo?.accountNumber || '1234567890'}</Text>
                  <Text>{tr('Tên tài khoản:', 'Account Name:')} {invoice.bankInfo?.accountName || 'BLUEMOON APARTMENT'}</Text>
                  <Text fontWeight="semibold">{tr('Nội dung chuyển khoản:', 'Payment Reference:')} {invoice.transferContent}</Text>
                </Box>
              </Flex>
            </Box>
          ) : (
            !error && (
              <Box>
                <Flex direction="column" gap={3} mb={4}>
                  <Flex justify="space-between">
                    <Text fontWeight="bold">{tr('Tên khoản đóng góp:', 'Contribution Name:')}</Text>
                    <Text>{contribution?.title || contribution?.name}</Text>
                  </Flex>
                  <Flex justify="space-between">
                    <Text fontWeight="bold">{tr('Loại:', 'Type:')}</Text>
                    <Text>{contribution?.contributionTypeName || contribution?.type?.name || tr('Đóng góp chung', 'General Contribution')}</Text>
                  </Flex>
                  <Flex justify="space-between">
                    <Text fontWeight="bold">{tr('Đã thu:', 'Collected:')}</Text>
                    <Text>{formatMoney(contribution?.totalAmount || contribution?.collected || 0)}</Text>
                  </Flex>
                  {(contribution?.targetAmount || contribution?.target) && (
                    <Flex justify="space-between">
                      <Text fontWeight="bold">{tr('Mục tiêu:', 'Target:')}</Text>
                      <Text>{formatMoney(contribution?.targetAmount || contribution?.target)}</Text>
                    </Flex>
                  )}
                  {(contribution?.targetAmount || contribution?.target) && (
                    <Flex justify="space-between">
                      <Text fontWeight="bold">{tr('Còn lại:', 'Remaining:')}</Text>
                      <Text>{formatMoney(Math.max(0, (contribution?.targetAmount || contribution?.target) - (contribution?.totalAmount || contribution?.collected || 0)))}</Text>
                    </Flex>
                  )}
                </Flex>

                <Divider my={4} />

                {contributionFormData?.apartments && contributionFormData.apartments.length > 0 && (
                  <FormControl isRequired mb={4}>
                    <FormLabel>{tr('Chọn căn hộ', 'Select Apartment')}</FormLabel>
                    <Select
                      name="apartmentNumber"
                      value={formValues.apartmentNumber}
                      onChange={handleInputChange}
                      placeholder={tr('Chọn căn hộ', 'Select apartment')}
                    >
                      {contributionFormData.apartments.map((apt) => (
                        <option key={apt.id} value={apt.apartmentNumber}>
                          {apt.apartmentNumber}
                        </option>
                      ))}
                    </Select>
                  </FormControl>
                )}

                <FormControl isRequired>
                  <FormLabel>{tr('Số tiền đóng góp', 'Contribution Amount')}</FormLabel>
                  <InputGroup>
                    <Input
                      name="amount"
                      type="number"
                      placeholder={tr('Nhập số tiền đóng góp', 'Enter contribution amount')}
                      value={formValues.amount}
                      onChange={handleInputChange}
                    />
                    <InputRightAddon children="USD" />
                  </InputGroup>
                </FormControl>
              </Box>
            )
          )}
        </ModalBody>

        <ModalFooter>
          {invoice ? (
            <Button variant="brand" onClick={handleClose}>
              {tr('Đóng', 'Close')}
            </Button>
          ) : (
            !error && (
              <>
                <Button
                  variant="brand"
                  mr={3}
                  onClick={handleSubmit}
                  isLoading={isSubmitting}
                  loadingText={tr('Đang xử lý', 'Processing')}
                  isDisabled={isLoading}
                >
                  {tr('Đóng góp', 'Contribute')}
                </Button>
                <Button onClick={handleClose}>{tr('Hủy', 'Cancel')}</Button>
              </>
            )
          )}
          {error && (
            <Button variant="ghost" onClick={handleClose}>
              {tr('Đóng', 'Close')}
            </Button>
          )}
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default ContributeModal; 
