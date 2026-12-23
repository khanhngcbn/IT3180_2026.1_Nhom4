import {
    Modal,
    ModalOverlay,
    ModalContent,
    ModalHeader,
    ModalBody,
    ModalFooter,
    ModalCloseButton,
    Button,
    FormControl,
    FormLabel,
    Input,
    Flex,
    Box,
    Text,
    useColorModeValue,
    Spinner,
  } from '@chakra-ui/react';
import Select from 'components/select/Select';
  import { useState, useEffect } from 'react';
  import * as React from 'react';
  import { WarningIcon } from '@chakra-ui/icons';
  import { MdCheckCircle } from 'react-icons/md';
  import { useLanguage } from 'contexts/LanguageContext';
  import { birthDateError, genderValue } from 'utils/residents';
  import { todayVn } from 'utils/vnFormat';
  
  const UserModal = ({ isOpen, onClose, mode, userData, onSubmit, error }) => {
    const { tr } = useLanguage();
    const brandStars = useColorModeValue('brand.500', 'brand.400');
    const textColor = useColorModeValue('secondaryGray.900', 'white');
    const [formData, setFormData] = React.useState({
      ...(mode === 'create'
        ? { name: '', email: '', password: '', status: 'THUONGTRU', phone: '' }
        : {}),
      ...(mode === 'edit' ? { status: 'THUONGTRU' } : {}),
      phone: '',
      ...(mode !== 'view' ? { role: 'ADMIN' } : { status: 'THUONGTRU' }),
      fullName: '',
      dateOfBirth: '',
      gender: '',
      apartmentNumbers: '',
    });
    const [isSubmitting, setIsSubmitting] = React.useState(false);
    const [submitSuccess, setSubmitSuccess] = React.useState(false);
    const [isFormValid, setIsFormValid] = React.useState(false);
  
    React.useEffect(() => {
      if (mode === 'edit' || mode === 'view') {
        setFormData({
          fullName: userData.fullName || '',
          dateOfBirth: userData.dateOfBirth || '',
          gender: genderValue(userData.gender),
          phone: userData.phone || '',
          role: userData.role || 'ADMIN',
          status: userData.status || 'THUONGTRU',
          apartmentNumbers: Array.isArray(userData.apartmentNumbers)
            ? userData.apartmentNumbers.join(',')
            : userData.apartmentNumbers || '',
          ...(mode === 'view' ? { email: userData.email || '' } : {}),
        });
      } else {
        setFormData({
          name: '',
          email: '',
          password: '',
          phone: '',
          role: 'ADMIN',
          fullName: '',
          dateOfBirth: '',
          gender: '',
          status: 'THUONGTRU',
          apartmentNumbers: '',
        });
      }
      setIsSubmitting(false);
      setSubmitSuccess(false);
    }, [mode, userData, isOpen]);
  
    React.useEffect(() => {
      const validateForm = () => {
        if (mode === 'create') {
          return (
            formData.name.trim() !== '' &&
            formData.email.trim() !== '' &&
            formData.password.trim() !== '' &&
            formData.phone.trim() !== '' &&
            formData.fullName.trim() !== '' &&
            !birthDateError(formData.dateOfBirth, todayVn()) &&
            formData.gender !== '' &&
            formData.apartmentNumbers.trim() !== '' &&
            formData.status !== ''
          );
        } else if (mode === 'edit') {
          return (
            formData.fullName.trim() !== '' &&
            !birthDateError(formData.dateOfBirth, todayVn()) &&
            formData.gender !== '' &&
            formData.phone.trim() !== '' &&
            formData.apartmentNumbers.trim() !== '' &&
            formData.status !== '' &&
            formData.role !== ''
          );
        }
        return true;
      };
      setIsFormValid(validateForm());
    }, [formData, mode]);
  
    const handleChange = (e) => {
      const { name, value } = e.target;
      setFormData((prev) => ({ ...prev, [name]: value }));
    };
  
    const handleSubmit = async (e) => {
      e.preventDefault();
      if (!isFormValid) return;
      setIsSubmitting(true);
      const success = await onSubmit(formData);
      if (success) {
        setSubmitSuccess(true);
        setTimeout(() => {
          setIsSubmitting(false);
          setSubmitSuccess(false);
          onClose();
        }, 1000);
      } else {
        setIsSubmitting(false);
      }
    };
  
    return (
      <Modal isOpen={isOpen} onClose={onClose} size="5xl">
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>
            {mode === 'create'
              ? tr('Tạo người dùng', 'Create User')
              : mode === 'edit'
                ? tr('Chỉnh sửa người dùng', 'Edit User')
                : tr('Chi tiết người dùng', 'User Details')}
          </ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <form onSubmit={handleSubmit}>
              <Flex direction="row" w="100%" gap="20px">
                <Box flex="1">
                  <FormControl>
                    {mode === 'create' && (
                      <>
                        <FormLabel
                          display="flex"
                          ms="4px"
                          fontSize="sm"
                          fontWeight="500"
                          color={textColor}
                          mb="8px"
                        >
                          {tr('Tên đăng nhập', 'Username')}<Text color={brandStars}>*</Text>
                        </FormLabel>
                        <Input
                          type="text"
                          name="name"
                          isRequired={true}
                          variant="auth"
                          fontSize="sm"
                          ms={{ base: '0px', md: '0px' }}
                          mb="24px"
                          fontWeight="500"
                          size="lg"
                          value={formData.name}
                          onChange={handleChange}
                          isReadOnly={mode === 'view'}
                        />
                        <FormLabel
                          display="flex"
                          ms="4px"
                          fontSize="sm"
                          fontWeight="500"
                          color={textColor}
                          mb="8px"
                        >
                          {tr('Mật khẩu', 'Password')}<Text color={brandStars}>*</Text>
                        </FormLabel>
                        <Input
                          type="password"
                          name="password"
                          isRequired={true}
                          variant="auth"
                          fontSize="sm"
                          ms={{ base: '0px', md: '0px' }}
                          mb="24px"
                          fontWeight="500"
                          size="lg"
                          value={formData.password}
                          onChange={handleChange}
                        />
                        <FormLabel
                          display="flex"
                          ms="4px"
                          fontSize="sm"
                          fontWeight="500"
                          color={textColor}
                          mb="8px"
                        >
                          Email<Text color={brandStars}>*</Text>
                        </FormLabel>
                        <Input
                          type="email"
                          name="email"
                          isRequired={true}
                          variant="auth"
                          fontSize="sm"
                          ms={{ base: '0px', md: '0px' }}
                          mb="24px"
                          fontWeight="500"
                          size="lg"
                          value={formData.email}
                          onChange={handleChange}
                          isReadOnly={mode === 'view'}
                        />
                        <FormLabel
                          display="flex"
                          ms="4px"
                          fontSize="sm"
                          fontWeight="500"
                          color={textColor}
                          mb="8px"
                        >
                          {tr('Số điện thoại', 'Phone')}<Text color={brandStars}>*</Text>
                        </FormLabel>
                        <Input
                          type="tel"
                          name="phone"
                          isRequired={true}
                          variant="auth"
                          fontSize="sm"
                          ms={{ base: '0px', md: '0px' }}
                          mb="24px"
                          fontWeight="500"
                          size="lg"
                          value={formData.phone}
                          onChange={handleChange}
                          isReadOnly={mode === 'view'}
                        />
                      </>
                    )}
                    {(mode === 'edit' || mode === 'view') && (
                      <>
                        <FormLabel
                          display="flex"
                          ms="4px"
                          fontSize="sm"
                          fontWeight="500"
                          color={textColor}
                          mb="8px"
                        >
                          {tr('Số điện thoại', 'Phone')}<Text color={brandStars}>*</Text>
                        </FormLabel>
                        <Input
                          type="tel"
                          name="phone"
                          isRequired={true}
                          variant="auth"
                          fontSize="sm"
                          ms={{ base: '0px', md: '0px' }}
                          mb="24px"
                          fontWeight="500"
                          size="lg"
                          value={formData.phone}
                          onChange={handleChange}
                          isReadOnly={mode === 'view'}
                        />
                      </>
                    )}
                    {(mode === 'create' || mode === 'edit') && (
                      <>
                        <FormLabel
                          display="flex"
                          ms="4px"
                          fontSize="sm"
                          fontWeight="500"
                          color={textColor}
                          mb="8px"
                        >
                          {tr('Vai trò', 'Role')}<Text color={brandStars}>*</Text>
                        </FormLabel>
                        <Select
                          name="role"
                          isRequired={true}
                          variant="auth"
                          fontSize="sm"
                          ms={{ base: '0px', md: '0px' }}
                          mb="24px"
                          fontWeight="500"
                          size="lg"
                          value={formData.role}
                          onChange={handleChange}
                          isDisabled={mode === 'view'}
                        >
                          <option value="ADMIN">{tr('Quản trị viên', 'ADMIN')}</option>
                          <option value="USER">{tr('Người dùng', 'USER')}</option>
                        </Select>
                      </>
                    )}
                    {mode === 'view' && userData.email && (
                      <>
                        <FormLabel
                          display="flex"
                          ms="4px"
                          fontSize="sm"
                          fontWeight="500"
                          color={textColor}
                          mb="8px"
                        >
                          Email<Text color={brandStars}>*</Text>
                        </FormLabel>
                        <Input
                          type="email"
                          name="email"
                          isRequired={true}
                          variant="auth"
                          fontSize="sm"
                          ms={{ base: '0px', md: '0px' }}
                          mb="24px"
                          fontWeight="500"
                          size="lg"
                          value={formData.email}
                          onChange={handleChange}
                          isReadOnly={true}
                        />
                      </>
                    )}
                  </FormControl>
                </Box>
                <Box flex="1">
                  <FormControl>
                    <FormLabel
                      display="flex"
                      ms="4px"
                      fontSize="sm"
                      fontWeight="500"
                      color={textColor}
                      mb="8px"
                    >
                      {tr('Họ và tên', 'Full name')}<Text color={brandStars}>*</Text>
                    </FormLabel>
                    <Input
                      name="fullName"
                      isRequired={true}
                      variant="auth"
                      fontSize="sm"
                      ms={{ base: '0px', md: '0px' }}
                      mb="24px"
                      fontWeight="500"
                      size="lg"
                      value={formData.fullName}
                      onChange={handleChange}
                      isReadOnly={mode === 'view'}
                    />
                    <FormLabel
                      display="flex"
                      ms="4px"
                      fontSize="sm"
                      fontWeight="500"
                      color={textColor}
                      mb="8px"
                    >
                      {tr('Ngày sinh', 'Date of birth')}<Text color={brandStars}>*</Text>
                    </FormLabel>
                    <Input
                      type="date"
                      max={todayVn()}
                      name="dateOfBirth"
                      isRequired={true}
                      variant="auth"
                      fontSize="sm"
                      ms={{ base: '0px', md: '0px' }}
                      mb="24px"
                      fontWeight="500"
                      size="lg"
                      value={formData.dateOfBirth}
                      onChange={handleChange}
                      isReadOnly={mode === 'view'}
                    />
                    <FormLabel
                      display="flex"
                      ms="4px"
                      fontSize="sm"
                      fontWeight="500"
                      color={textColor}
                      mb="8px"
                    >
                      {tr('Giới tính', 'Gender')}<Text color={brandStars}>*</Text>
                    </FormLabel>
                    <Select
                      name="gender"
                      isRequired={true}
                      variant="auth"
                      fontSize="sm"
                      ms={{ base: '0px', md: '0px' }}
                      mb="24px"
                      fontWeight="500"
                      size="lg"
                      placeholder={tr('Chọn giới tính', 'Select gender')}
                      value={formData.gender}
                      onChange={handleChange}
                      isDisabled={mode === 'view'}
                    >
                      <option value="Nam">{tr('Nam', 'Male')}</option>
                      <option value="Nữ">{tr('Nữ', 'Female')}</option>
                    </Select>
                    <FormLabel
                      display="flex"
                      ms="4px"
                      fontSize="sm"
                      fontWeight="500"
                      color={textColor}
                      mb="8px"
                    >
                      {tr('Trạng thái cư trú', 'Status')}<Text color={brandStars}>*</Text>
                    </FormLabel>
                    <Select
                      name="status"
                      isRequired={true}
                      variant="auth"
                      fontSize="sm"
                      ms={{ base: '0px', md: '0px' }}
                      mb="24px"
                      fontWeight="500"
                      size="lg"
                      value={formData.status}
                      onChange={handleChange}
                      isDisabled={mode === 'view'}
                    >
                      <option value="THUONGTRU">{tr('Thường trú', 'THUONGTRU')}</option>
                      <option value="TAMTRU">{tr('Tạm trú', 'TAMTRU')}</option>
                      <option value="TAMVANG">{tr('Tạm vắng', 'TAMVANG')}</option>
                    </Select>
                    <FormLabel
                      display="flex"
                      ms="4px"
                      fontSize="sm"
                      fontWeight="500"
                      color={textColor}
                      mb="8px"
                    >
                      {tr('Số căn hộ', 'Apartment Numbers')}<Text color={brandStars}>*</Text>
                    </FormLabel>
                    <Input
                      type="text"
                      name="apartmentNumbers"
                      isRequired={true}
                      variant="auth"
                      fontSize="sm"
                      ms={{ base: '0px', md: '0px' }}
                      mb="24px"
                      fontWeight="500"
                      size="lg"
                      value={formData.apartmentNumbers}
                      onChange={handleChange}
                      isReadOnly={mode === 'view'}
                    />
                    {error && (
                      <Box ms="4px" mb="8px">
                        {error.map((errMsg, index) => (
                          <Text
                            key={index}
                            fontSize="sm"
                            fontWeight="bold"
                            color="red.500"
                            display="flex"
                            alignItems="center"
                          >
                            <WarningIcon boxSize={4} color="red.500" mr={2} />
                            {errMsg}
                          </Text>
                        ))}
                      </Box>
                    )}
                  </FormControl>
                </Box>
              </Flex>
            </form>
          </ModalBody>
          <ModalFooter>
            {mode !== 'view' && (
              <Button
                variant="darkBrand"
                color="white"
                fontSize="sm"
                fontWeight="500"
                borderRadius="10px"
                px="15px"
                py="5px"
                onClick={handleSubmit}
                isDisabled={isSubmitting || !isFormValid}
                leftIcon={
                  isSubmitting ? (
                    <Spinner size="sm" />
                  ) : submitSuccess ? (
                    <MdCheckCircle />
                  ) : null
                }
              >
                {isSubmitting ? tr('Đang lưu...', 'Saving...') : submitSuccess ? tr('Thành công', 'Success') : tr('Lưu', 'Save')}
              </Button>
            )}
            <Button
              variant="whiteBrand"
              color="dark"
              fontSize="sm"
              fontWeight="500"
              borderRadius="10px"
              px="15px"
              py="5px"
              onClick={onClose}
              ml={3}
            >
              {tr('Đóng', 'Close')}
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    );
  };
  
  export default UserModal;