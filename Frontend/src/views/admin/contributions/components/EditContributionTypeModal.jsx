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
  useToast,
  Switch,
  Flex,
  Text,
} from '@chakra-ui/react';

import { updateContributionType } from '../services/contributionService';
import { useLanguage } from 'contexts/LanguageContext';

const EditContributionTypeModal = ({ isOpen, onClose, contributionType, onRefresh }) => {
  const { tr } = useLanguage();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (isOpen && contributionType) {
      setName(contributionType.name || '');
      setDescription(contributionType.description || '');
      setIsActive(contributionType.isActive !== undefined ? contributionType.isActive : true);
    }
  }, [isOpen, contributionType]);

  const handleSubmit = async () => {
    if (!name) {
      toast({
        title: tr('Lỗi', 'Error'),
        description: tr('Vui lòng nhập tên loại đóng góp', 'Please enter a contribution type name'),
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    setIsLoading(true);
    try {
      await updateContributionType(contributionType.id, {
        name,
        description,
        isActive,
      });

      toast({
        title: tr('Thành công', 'Success'),
        description: tr('Cập nhật loại đóng góp thành công', 'Contribution type updated successfully'),
        status: 'success',
        duration: 3000,
        isClosable: true,
      });

      onClose();
      onRefresh();
    } catch (error) {
      toast({
        title: tr('Lỗi', 'Error'),
        description: tr('Không thể cập nhật loại đóng góp, vui lòng thử lại sau.', 'Unable to update contribution type, please try again later.'),
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="xl">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>{tr('Chỉnh sửa loại đóng góp', 'Edit Contribution Type')}</ModalHeader>
        <ModalCloseButton />
        <ModalBody pb={6}>
          <FormControl isRequired>
            <FormLabel fontSize="sm" fontWeight="500">{tr('Tên loại đóng góp', 'Contribution Type Name')}</FormLabel>
            <Input
              placeholder={tr('Nhập tên loại đóng góp', 'Enter contribution type name')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              size="lg"
              fontSize="sm"
              borderRadius="15px"
            />
          </FormControl>

          <FormControl mt={4}>
            <FormLabel fontSize="sm" fontWeight="500">{tr('Mô tả', 'Description')}</FormLabel>
            <Textarea
              placeholder={tr('Nhập mô tả loại đóng góp', 'Enter contribution type description')}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              size="lg"
              fontSize="sm"
              borderRadius="15px"
            />
          </FormControl>
          
          <FormControl mt={4}>
            <Flex align="center">
              <FormLabel htmlFor="is-active-edit" mb="0" fontSize="sm" fontWeight="500">
                {tr('Trạng thái hoạt động', 'Active Status')}
              </FormLabel>
              <Switch 
                id="is-active-edit" 
                isChecked={isActive} 
                onChange={(e) => setIsActive(e.target.checked)}
                colorScheme="green"
              />
              <Text ml={2} fontSize="sm">
                {isActive ? tr('Đang hoạt động', 'Active') : tr('Ngừng hoạt động', 'Inactive')}
              </Text>
            </Flex>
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
            {tr('Lưu', 'Save')}
          </Button>
          <Button onClick={onClose}>{tr('Hủy', 'Cancel')}</Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default EditContributionTypeModal; 
