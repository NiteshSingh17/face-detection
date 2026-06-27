import React, { useState } from 'react'
import {
  AppBar,
  Toolbar,
  Typography,
  Button,
  IconButton,
  Menu,
  MenuItem,
  Avatar,
  Box,
  useTheme,
  useMediaQuery,
  Chip
} from '@mui/material'
import {
  Add as AddIcon,
  Logout as LogoutIcon,
  Notifications as NotificationsIcon,
  Menu as MenuIcon,
  Person as PersonIcon,
  MoreVert as MoreVertIcon
} from '@mui/icons-material'
import { User } from '../types'

interface ResponsiveAppBarProps {
  user: User
  onLogout: () => void
  onShowAlerts: () => void
  onShowAddCamera: () => void
  alertCount?: number
}

const ResponsiveAppBar: React.FC<ResponsiveAppBarProps> = ({
  user,
  onLogout,
  onShowAlerts,
  onShowAddCamera,
  alertCount = 0
}) => {
  const theme = useTheme()
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null)
  
  // Responsive breakpoints
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))    // < 600px
  const isTablet = useMediaQuery(theme.breakpoints.down('md'))    // < 900px
  const isDesktop = useMediaQuery(theme.breakpoints.up('md'))     // >= 900px

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget)
  }

  const handleMenuClose = () => {
    setAnchorEl(null)
  }

  const handleMenuAction = (action: () => void) => {
    action()
    handleMenuClose()
  }

  return (
    <AppBar position="static" elevation={2}>
      <Toolbar sx={{ minHeight: { xs: 56, sm: 64 } }}>
        
        {/* Logo/Title */}
        <Typography 
          variant={isMobile ? "h6" : "h5"} 
          component="div" 
          sx={{ 
            flexGrow: 1,
            fontSize: { xs: '1.1rem', sm: '1.25rem', md: '1.5rem' },
            fontWeight: 600,
            display: { xs: 'block', sm: 'block' }
          }}
        >
          {isMobile ? 'Face Detect' : 'Face Detection Dashboard'}
        </Typography>

        {/* Desktop (md+) */}
        {isDesktop && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            {/* Welcome message */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Avatar sx={{ width: 32, height: 32, bgcolor: 'secondary.main' }}>
                <PersonIcon fontSize="small" />
              </Avatar>
              <Typography variant="body2" sx={{ color: 'inherit' }}>
                Welcome, {user.username}
              </Typography>
            </Box>

            {/* Add Camera Button */}
            <Button
              color="inherit"
              onClick={onShowAddCamera}
              startIcon={<AddIcon />}
              variant="outlined"
              sx={{
                borderColor: 'rgba(255,255,255,0.3)',
                '&:hover': { borderColor: 'rgba(255,255,255,0.7)' }
              }}
            >
              Add Camera
            </Button>

            {/* Alerts Button */}
            {/* <Button
              color="inherit"
              onClick={onShowAlerts}
              startIcon={
                <NotificationsIcon />
              }
              sx={{ position: 'relative' }}
            >
              Alerts
              {alertCount > 0 && (
                <Chip
                  label={alertCount}
                  size="small"
                  color="error"
                  sx={{
                    position: 'absolute',
                    top: -8,
                    right: -8,
                    height: 20,
                    fontSize: '0.75rem'
                  }}
                />
              )}
            </Button> */}

            {/* Logout Button */}
            <Button
              color="inherit"
              onClick={onLogout}
              startIcon={<LogoutIcon />}
              variant="text"
            >
              Logout
            </Button>
          </Box>
        )}

        {/* Tablet Layout (sm to md) */}
        {isTablet && !isMobile && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="body2" sx={{ mr: 1 }}>
              {user.username}
            </Typography>
            
            {/* Icon buttons for tablet */}
            <IconButton color="inherit" onClick={onShowAddCamera}>
              <AddIcon />
            </IconButton>
            
            {/* <IconButton 
              color="inherit" 
              onClick={onShowAlerts}
              sx={{ position: 'relative' }}
            >
              <NotificationsIcon />
              {alertCount > 0 && (
                <Chip
                  label={alertCount}
                  size="small"
                  color="error"
                  sx={{
                    position: 'absolute',
                    top: -4,
                    right: -4,
                    height: 18,
                    fontSize: '0.7rem'
                  }}
                />
              )}
            </IconButton> */}
            
            <IconButton color="inherit" onClick={onLogout}>
              <LogoutIcon />
            </IconButton>
          </Box>
        )}

        {/* Mobile Layout (xs) */}
        {isMobile && (
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            {/* User avatar */}
            <Avatar sx={{ width: 28, height: 28, bgcolor: 'secondary.main', mr: 1 }}>
              <PersonIcon fontSize="small" />
            </Avatar>
            
            {/* Mobile menu button */}
            <IconButton
              color="inherit"
              onClick={handleMenuOpen}
              edge="end"
            >
              <MoreVertIcon />
            </IconButton>
          </Box>
        )}

        {/* Mobile Menu */}
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={handleMenuClose}
          anchorOrigin={{
            vertical: 'bottom',
            horizontal: 'right',
          }}
          transformOrigin={{
            vertical: 'top',
            horizontal: 'right',
          }}
        >
          <MenuItem onClick={() => handleMenuAction(onShowAddCamera)}>
            <AddIcon sx={{ mr: 1 }} />
            Add Camera
          </MenuItem>
          {/* <MenuItem onClick={() => handleMenuAction(onShowAlerts)}>
            <NotificationsIcon sx={{ mr: 1 }} />
            Alerts {alertCount > 0 && `(${alertCount})`}
          </MenuItem> */}
          <MenuItem onClick={() => handleMenuAction(onLogout)}>
            <LogoutIcon sx={{ mr: 1 }} />
            Logout
          </MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  )
}

export default ResponsiveAppBar
