import { useState } from 'react';
import { MdDelete, MdEdit, MdVisibility } from 'react-icons/md';
import { Icon, IconButton, Spinner, Flex, Text } from '@chakra-ui/react';
import { createColumnHelper } from '@tanstack/react-table';
import { useToast } from '@chakra-ui/react';
import { useLanguage } from 'contexts/LanguageContext';

const columnHelper = createColumnHelper();
const API_BASE_URL = process.env.REACT_APP_API_BASE_URL;

const ActionsHeader = () => {
  const { tr } = useLanguage();
  return (
    <Text fontSize={{ sm: '10px', lg: '12px' }} color="gray.400">
      {tr('Thao tác', 'Options')}
    </Text>
  );
};

const ActionsCell = ({ row, onDeleted, toast, handleEdit, handleView, tableData }) => {
  const { tr } = useLanguage();
  const [isDeleting, setIsDeleting] = useState(false);
  const isAdmin = row.name === 'admin';

  const handleDelete = async () => {
    if (isAdmin) {
      toast({
        title: tr('Thao tác bị chặn!', 'Action blocked!'),
        description: tr('Không thể xóa tài khoản quản trị viên.', 'Cannot delete admin account.'),
        status: 'warning',
        duration: 2000,
        isClosable: true,
      });
      return;
    }

    try {
      const token = localStorage.getItem('token');
      if (!token) {
        console.log('Authentication failed: No token found!');
        return;
      }

      setIsDeleting(true);
      const response = await fetch(`${API_BASE_URL}/api/admin/users/delete/${row.id}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw Object.assign(new Error(`HTTP ${response.status}`), { status: response.status });
      }

      onDeleted([row.id]);

      toast({
        title: tr('Đã xóa người dùng', 'User deleted'),
        description: tr(`Người dùng có ID: ${row.id} đã được xóa thành công.`, `User with ID: ${row.id} has been deleted successfully.`),
        status: 'success',
        duration: 2000,
        isClosable: true,
      });
    } catch (error) {
      console.error('Error deleting user:', error);
      setIsDeleting(false);
      const reasons = {
        403: tr('Bạn không có quyền xóa tài khoản này.', 'You are not allowed to delete this account.'),
        409: tr(
          'Cư dân này đã gửi phản ánh nên không xóa được. Hãy vô hiệu hóa tài khoản.',
          'This resident has sent complaints, so the account cannot be deleted. Deactivate it instead.'
        ),
      };
      toast({
        title: tr('Xóa thất bại!', 'Deletion failed!'),
        description: reasons[error.status]
          || tr('Đã xảy ra lỗi khi xóa người dùng.', 'An error occurred while deleting the user.'),
        status: 'error',
        duration: 4000,
        isClosable: true,
      });
    }
  };

  return (
    <Flex>
      <IconButton
        aria-label={tr('Xem người dùng', 'View User')}
        icon={<Icon as={MdVisibility} w="24px" h="24px" color="black.600" />}
        size="sm"
        variant="ghost"
        onClick={() => handleView(row.id)}
      />
      <IconButton
        aria-label={tr('Chỉnh sửa người dùng', 'Edit User')}
        icon={<Icon as={MdEdit} w="24px" h="24px" color="blue.500" />}
        size="sm"
        variant="ghost"
        onClick={() => handleEdit(row.id)}
        isDisabled={isAdmin}
      />
      <IconButton
        aria-label={tr('Xóa người dùng', 'Delete User')}
        icon={
          isDeleting ? (
            <Spinner size="sm" color="red.500" />
          ) : (
            <Icon as={MdDelete} w="24px" h="24px" color="red.500" />
          )
        }
        size="sm"
        variant="ghost"
        onClick={handleDelete}
        isDisabled={isAdmin || isDeleting}
      />
    </Flex>
  );
};

const columnsIcon = ({ onDeleted, toast, handleEdit, handleView, tableData }) => {
  return [
    columnHelper.display({
      id: 'actions',
      header: () => <ActionsHeader />,
      cell: (info) => (
        <ActionsCell
          row={info.row.original}
          onDeleted={onDeleted}
          toast={toast}
          handleEdit={handleEdit}
          handleView={handleView}
          tableData={tableData}
        />
      ),
    }),
  ];
};

export default columnsIcon;