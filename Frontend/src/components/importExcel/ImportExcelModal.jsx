import * as React from 'react';
import {
  Alert,
  AlertDescription,
  AlertIcon,
  Box,
  Button,
  Input,
  Link,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Table,
  Tbody,
  Td,
  Text,
  Th,
  Thead,
  Tr,
  useToast,
} from '@chakra-ui/react';
import { FiDownload, FiUpload } from 'react-icons/fi';
import api from 'services/apiConfig';
import { useLanguage } from 'contexts/LanguageContext';

const MAX_FILE_SIZE = 1024 * 1024; // giới hạn tải lên của backend

/**
 * Hộp thoại nhập dữ liệu từ Excel, dùng chung cho căn hộ và cư dân.
 * Backend kiểm tra cả file: có dòng sai thì trả danh sách lỗi và không lưu dòng nào.
 */
export default function ImportExcelModal({ isOpen, onClose, title, endpoint, templateUrl, note, onImported }) {
  const { tr } = useLanguage();
  const toast = useToast();
  const [file, setFile] = React.useState(null);
  const [error, setError] = React.useState('');
  const [rowErrors, setRowErrors] = React.useState([]);
  const [isSending, setIsSending] = React.useState(false);

  React.useEffect(() => {
    if (!isOpen) return;
    setFile(null);
    setError('');
    setRowErrors([]);
  }, [isOpen]);

  const chooseFile = (e) => {
    const chosen = e.target.files?.[0] || null;
    e.target.value = ''; // để chọn lại đúng file vừa sửa vẫn được nhận
    if (!chosen) return;
    setRowErrors([]);
    if (!chosen.name.toLowerCase().endsWith('.xlsx')) {
      setFile(null);
      setError(tr('Chỉ nhận file Excel đuôi .xlsx', 'Only .xlsx files are accepted'));
      return;
    }
    if (chosen.size > MAX_FILE_SIZE) {
      setFile(null);
      setError(tr('File quá lớn, tối đa 1 MB', 'The file is too large, 1 MB at most'));
      return;
    }
    setError('');
    setFile(chosen);
  };

  const send = async () => {
    setIsSending(true);
    setError('');
    setRowErrors([]);
    try {
      const body = new FormData();
      body.append('file', file);
      const res = await api.post(endpoint, body, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast({ title: res.data.message, status: 'success', duration: 3000, isClosable: true });
      onImported();
      onClose();
    } catch (e) {
      setError(e.response?.data?.message || tr('Không nhập được file', 'Could not import the file'));
      setRowErrors(Array.isArray(e.response?.data?.errors) ? e.response.data.errors : []);
      setFile(null); // sửa file xong phải chọn lại, trình duyệt không đọc được file đã thay đổi
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="xl" closeOnOverlayClick={!isSending} closeOnEsc={!isSending} scrollBehavior="inside">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>{title}</ModalHeader>
        <ModalCloseButton isDisabled={isSending} />
        <ModalBody>
          <Text fontSize="sm" mb="12px">
            {tr('Chọn file .xlsx theo đúng các cột của file mẫu, mỗi lần tối đa 300 dòng.',
              'Choose an .xlsx file with the same columns as the template, 300 rows at most.')}
          </Text>
          <Link href={templateUrl} download color="brand.500" fontSize="sm" fontWeight="700" display="inline-flex" alignItems="center" gap="6px" mb="16px">
            <FiDownload />{tr('Tải file mẫu', 'Download the template')}
          </Link>
          {note && <Text fontSize="sm" color="gray.500" mb="16px">{note}</Text>}
          <Box display="flex" alignItems="center" gap="12px" mb="16px">
            <Button as="label" htmlFor="import-excel-file" variant="outline" fontSize="sm" fontWeight="500" borderRadius="10px" cursor="pointer" isDisabled={isSending} flexShrink={0}>
              {tr('Chọn file', 'Choose file')}
            </Button>
            <Text fontSize="sm" noOfLines={1}>{file ? file.name : tr('Chưa chọn file', 'No file chosen')}</Text>
            <Input
              id="import-excel-file"
              type="file"
              accept=".xlsx"
              aria-label={tr('File Excel', 'Excel file')}
              onChange={chooseFile}
              isDisabled={isSending}
              position="absolute"
              w="1px"
              h="1px"
              p="0"
              opacity={0}
              pointerEvents="none"
            />
          </Box>
          {error && (
            <Alert status="error" borderRadius="10px" mb="12px">
              <AlertIcon />
              <AlertDescription fontSize="sm">{error}</AlertDescription>
            </Alert>
          )}
          {rowErrors.length > 0 && (
            <Table size="sm" variant="simple">
              <Thead>
                <Tr><Th w="80px">{tr('Dòng', 'Row')}</Th><Th>{tr('Lỗi', 'Problem')}</Th></Tr>
              </Thead>
              <Tbody>
                {rowErrors.map((r) => (
                  <Tr key={r.row}><Td fontWeight="700">{r.row}</Td><Td>{r.message}</Td></Tr>
                ))}
              </Tbody>
            </Table>
          )}
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" fontSize="sm" mr={3} onClick={onClose} isDisabled={isSending}>{tr('Hủy', 'Cancel')}</Button>
          <Button
            leftIcon={<FiUpload />}
            variant="darkBrand"
            color="white"
            fontSize="sm"
            fontWeight="500"
            borderRadius="10px"
            onClick={send}
            isDisabled={!file}
            isLoading={isSending}
            loadingText={tr('Đang nhập...', 'Importing...')}
          >
            {tr('Nhập dữ liệu', 'Import')}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}
