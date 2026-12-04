import React from 'react';
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  Button,
  Text,
} from '@chakra-ui/react';
import { useLanguage } from 'contexts/LanguageContext';

const DeleteConfirmationModal = ({ isOpen, onClose, onConfirm, title, message }) => {
  const { tr } = useLanguage();
  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered>
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>{title || tr('Xác nhận xóa', 'Confirm Delete')}</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <Text>{message || tr('Bạn có chắc chắn muốn xóa mục này không?', 'Are you sure you want to delete this item?')}</Text>
        </ModalBody>

        <ModalFooter>
          <Button 
            variant="darkBrand" 
            color="white" 
            mr={3} 
            onClick={onConfirm}
          >
            {tr('Xóa', 'Delete')}
          </Button>
          <Button variant="outline" onClick={onClose}>
            {tr('Hủy', 'Cancel')}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default DeleteConfirmationModal; 