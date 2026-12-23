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
  Textarea,
  InputGroup,
  InputRightAddon,
  useToast,
} from '@chakra-ui/react';
import Select from 'components/select/Select';

import { updateContribution, getContributionTypeFormData } from '../services/contributionService';
import { useLanguage } from 'contexts/LanguageContext';

const EditContributionModal = ({ isOpen, onClose, contribution, onRefresh }) => {
  const { tr } = useLanguage();
  const [formData, setFormData] = useState({
    name: '',
    typeId: '',
    description: '',
    target: '',
    startDate: '',
    endDate: '',
  });
  const [contributionTypes, setContributionTypes] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (isOpen && contribution) {
      setFormData({
        name: contribution.name || '',
        typeId: contribution.type?.id || '',
        description: contribution.description || '',
        target: contribution.target || '',
        startDate: contribution.startDate ? new Date(contribution.startDate).toISOString().split('T')[0] : '',
        endDate: contribution.endDate ? new Date(contribution.endDate).toISOString().split('T')[0] : '',
      });
      fetchContributionTypes();
    }
  }, [isOpen, contribution]);

  const fetchContributionTypes = async () => {
    try {
      const data = await getContributionTypeFormData();
      setContributionTypes(data.types || []);
    } catch (error) {
      toast({
        title: tr('Lỗi', 'Error'),
        description: tr('Không thể tải danh sách loại đóng góp', 'Unable to load contribution types'),
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value,
    });
  };

  const handleSubmit = async () => {
    if (!formData.name) {
      toast({
        title: tr('Lỗi', 'Error'),
        description: tr('Vui lòng nhập tên đóng góp', 'Please enter a contribution name'),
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
        target: formData.target ? Number(formData.target) : null,
      };

      await updateContribution(contribution.id, payload);
      toast({
        title: tr('Thành công', 'Success'),
        description: tr('Đã cập nhật đóng góp', 'Contribution updated successfully'),
        status: 'success',
        duration: 3000,
        isClosable: true,
      });

      onClose();
      onRefresh();
    } catch (error) {
      toast({
        title: tr('Lỗi', 'Error'),
        description: tr('Không thể cập nhật đóng góp, vui lòng thử lại sau.', 'Unable to update contribution, please try again later.'),
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="lg">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>{tr('Chỉnh sửa đóng góp', 'Edit Contribution')}</ModalHeader>
        <ModalCloseButton />
        <ModalBody pb={6}>
          <FormControl isRequired mb={4}>
            <FormLabel>{tr('Tên đóng góp', 'Contribution Name')}</FormLabel>
            <Input
              name="name"
              placeholder={tr('Nhập tên đóng góp', 'Enter contribution name')}
              value={formData.name}
              onChange={handleChange}
            />
          </FormControl>

          <FormControl mb={4}>
            <FormLabel>{tr('Loại đóng góp', 'Contribution Type')}</FormLabel>
            <Select
              name="typeId"
              placeholder={tr('Chọn loại đóng góp', 'Select contribution type')}
              value={formData.typeId}
              onChange={handleChange}
            >
              {contributionTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </Select>
          </FormControl>

          <FormControl mb={4}>
            <FormLabel>{tr('Mô tả', 'Description')}</FormLabel>
            <Textarea
              name="description"
              placeholder={tr('Nhập mô tả đóng góp', 'Enter contribution description')}
              value={formData.description}
              onChange={handleChange}
            />
          </FormControl>

          <FormControl mb={4}>
            <FormLabel>{tr('Mục tiêu (để trống nếu không giới hạn)', 'Target Amount (leave empty if unlimited)')}</FormLabel>
            <InputGroup>
              <Input
                name="target"
                type="number"
                placeholder={tr('Nhập mục tiêu đóng góp', 'Enter target amount')}
                value={formData.target}
                onChange={handleChange}
              />
              <InputRightAddon children="VNĐ" />
            </InputGroup>
          </FormControl>

          <FormControl mb={4}>
            <FormLabel>{tr('Ngày bắt đầu', 'Start Date')}</FormLabel>
            <Input
              name="startDate"
              type="date"
              value={formData.startDate}
              onChange={handleChange}
            />
          </FormControl>

          <FormControl mb={4}>
            <FormLabel>{tr('Ngày kết thúc (để trống nếu không giới hạn)', 'End Date (leave empty if unlimited)')}</FormLabel>
            <Input
              name="endDate"
              type="date"
              value={formData.endDate}
              onChange={handleChange}
            />
          </FormControl>
        </ModalBody>

        <ModalFooter>
          <Button
            variant="brand"
            mr={3}
            onClick={handleSubmit}
            isLoading={isLoading}
          >
            {tr('Lưu', 'Save')}
          </Button>
          <Button onClick={onClose}>{tr('Hủy', 'Cancel')}</Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default EditContributionModal; 
