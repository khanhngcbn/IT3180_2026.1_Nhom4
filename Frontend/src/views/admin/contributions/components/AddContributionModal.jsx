import React, { useState } from 'react';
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
  Textarea,
  Select,
  InputGroup,
  InputRightAddon,
  useToast,
} from '@chakra-ui/react';

import { createAdminContribution } from '../services/contributionService';
import { useLanguage } from 'contexts/LanguageContext';

const AddContributionModal = ({ isOpen, onClose, contributionTypes = [], onRefresh }) => {
  const { tr } = useLanguage();
  const [formData, setFormData] = useState({
    title: '',
    contributionTypeId: '',
    description: '',
    targetAmount: '',
    startDate: '',
    endDate: '',
  });

  const [isLoading, setIsLoading] = useState(false);
  const toast = useToast();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleSubmit = async () => {
    if (!formData.title) {
      toast({
        title: tr('Lỗi', 'Error'),
        description: tr('Vui lòng nhập tiêu đề khoản đóng góp', 'Please enter a contribution title'),
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    if (!formData.contributionTypeId) {
      toast({
        title: tr('Lỗi', 'Error'),
        description: tr('Vui lòng chọn loại đóng góp', 'Please select a contribution type'),
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    if (!formData.startDate) {
      toast({
        title: tr('Lỗi', 'Error'),
        description: tr('Vui lòng chọn ngày bắt đầu', 'Start date is required'),
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    if (!formData.endDate) {
      toast({
        title: tr('Lỗi', 'Error'),
        description: tr('Vui lòng chọn ngày kết thúc', 'End date is required'),
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    const today = new Date();
    const endDate = new Date(formData.endDate);
    if (endDate <= today) {
      toast({
        title: tr('Lỗi', 'Error'),
        description: tr('Ngày kết thúc phải ở trong tương lai', 'End date must be in the future'),
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setIsLoading(true);
    try {
      const payload = {
        ...formData,
        targetAmount: formData.targetAmount ? Number(formData.targetAmount) : null,
        contributionTypeId: Number(formData.contributionTypeId),
      };

      console.log('Submitting payload:', payload);
      await createAdminContribution(payload);
      toast({
        title: tr('Thành công', 'Success'),
        description: tr('Tạo khoản đóng góp mới thành công', 'New contribution created successfully'),
        status: 'success',
        duration: 3000,
        isClosable: true,
      });

      setFormData({
        title: '',
        contributionTypeId: '',
        description: '',
        targetAmount: '',
        startDate: '',
        endDate: '',
      });

      onClose();
      onRefresh();
    } catch (error) {
      toast({
        title: tr('Lỗi', 'Error'),
        description: tr('Không thể tạo khoản đóng góp, vui lòng thử lại sau.', 'Unable to create contribution, please try again later.'),
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setFormData({
      title: '',
      contributionTypeId: '',
      description: '',
      targetAmount: '',
      startDate: '',
      endDate: '',
    });
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="5xl">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>{tr('Tạo khoản đóng góp mới', 'Create New Contribution')}</ModalHeader>
        <ModalCloseButton />
        <ModalBody pb={6}>
          <FormControl isRequired mb={4}>
            <FormLabel fontSize="sm" fontWeight="500">{tr('Tiêu đề khoản đóng góp', 'Contribution Title')}</FormLabel>
            <Input
              name="title"
              placeholder={tr('Nhập tiêu đề khoản đóng góp', 'Enter contribution title')}
              value={formData.title}
              onChange={handleChange}
              size="lg"
              fontSize="sm"
              borderRadius="15px"
            />
          </FormControl>

          <FormControl isRequired mb={4}>
            <FormLabel fontSize="sm" fontWeight="500">{tr('Loại đóng góp', 'Contribution Type')}</FormLabel>
            <Select
              name="contributionTypeId"
              placeholder={tr('Chọn loại đóng góp', 'Select contribution type')}
              value={formData.contributionTypeId}
              onChange={handleChange}
              size="lg"
              fontSize="sm"
              borderRadius="15px"
            >
              {contributionTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </Select>
          </FormControl>

          <FormControl mb={4}>
            <FormLabel fontSize="sm" fontWeight="500">{tr('Mô tả', 'Description')}</FormLabel>
            <Textarea
              name="description"
              placeholder={tr('Nhập mô tả khoản đóng góp', 'Enter contribution description')}
              value={formData.description}
              onChange={handleChange}
              size="lg"
              fontSize="sm"
              borderRadius="15px"
            />
          </FormControl>

          <FormControl mb={4}>
            <FormLabel fontSize="sm" fontWeight="500">{tr('Số tiền mục tiêu (để trống nếu không giới hạn)', 'Target Amount (leave empty if unlimited)')}</FormLabel>
            <InputGroup size="lg">
              <Input
                name="targetAmount"
                type="number"
                placeholder={tr('Nhập số tiền mục tiêu', 'Enter target amount')}
                value={formData.targetAmount}
                onChange={handleChange}
                fontSize="sm"
                borderRadius="15px"
              />
              <InputRightAddon children="VND" />
            </InputGroup>
          </FormControl>

          <FormControl isRequired mb={4}>
            <FormLabel fontSize="sm" fontWeight="500">{tr('Ngày bắt đầu', 'Start Date')}</FormLabel>
            <Input
              name="startDate"
              type="date"
              value={formData.startDate}
              onChange={handleChange}
              size="lg"
              fontSize="sm"
              borderRadius="15px"
            />
          </FormControl>

          <FormControl isRequired mb={4}>
            <FormLabel fontSize="sm" fontWeight="500">{tr('Ngày kết thúc', 'End Date')}</FormLabel>
            <Input
              name="endDate"
              type="date"
              value={formData.endDate}
              onChange={handleChange}
              size="lg"
              fontSize="sm"
              borderRadius="15px"
              min={new Date().toISOString().split('T')[0]}
            />
          </FormControl>
        </ModalBody>

        <ModalFooter>
          <Button
            variant="darkBrand"
            color="white"
            mr={3}
            onClick={handleSubmit}
            isLoading={isLoading}
          >
            {tr('Tạo mới', 'Create')}
          </Button>
          <Button onClick={handleClose}>{tr('Hủy', 'Cancel')}</Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default AddContributionModal; 
