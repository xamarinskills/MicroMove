import { describe, it, expect, vi } from 'vitest'
import { screen, fireEvent } from '@testing-library/react'
import { renderWithProviders } from '../utils'
import LandingPage from '../../pages/LandingPage'

// Mock Web Audio Context in jsdom
class MockAudioContext {
  currentTime = 0
  createGain = vi.fn(() => ({
    gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() },
    connect: vi.fn(),
  }))
  createBiquadFilter = vi.fn(() => ({
    frequency: { setValueAtTime: vi.fn() },
    Q: { setValueAtTime: vi.fn() },
    connect: vi.fn(),
  }))
  createOscillator = vi.fn(() => ({
    type: 'sine',
    frequency: { setValueAtTime: vi.fn() },
    detune: { setValueAtTime: vi.fn() },
    start: vi.fn(),
    stop: vi.fn(),
    connect: vi.fn(),
  }))
  resume = vi.fn()
  close = vi.fn()
  destination = {}
}

vi.stubGlobal('AudioContext', MockAudioContext)
vi.stubGlobal('webkitAudioContext', MockAudioContext)

// Mock IntersectionObserver
class MockIntersectionObserver {
  observe = vi.fn()
  unobserve = vi.fn()
  disconnect = vi.fn()
}

vi.stubGlobal('IntersectionObserver', MockIntersectionObserver)

describe('LandingPage Component', () => {
  it('renders landing page hero headline and core elements', () => {
    renderWithProviders(<LandingPage />)

    // Hero title check
    expect(screen.getByText(/Move More/i)).toBeInTheDocument()
    expect(screen.getByText(/Hurt Less/i)).toBeInTheDocument()
    expect(screen.getByText(/Work Better/i)).toBeInTheDocument()

    // CTA buttons check
    expect(screen.getByRole('button', { name: /Start for Free/i })).toBeInTheDocument()

    // Stats check
    expect(screen.getByText('Micro-Exercises')).toBeInTheDocument()
    expect(screen.getByText('Per Break')).toBeInTheDocument()
  })

  it('renders navigation links and action buttons', () => {
    renderWithProviders(<LandingPage />)

    // Navbar branding and links
    expect(screen.getAllByText(/Micro/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText(/Features/i).length).toBeGreaterThan(0)
    expect(screen.getAllByText('Pricing').length).toBeGreaterThan(0)
    expect(screen.getByText('Log in')).toBeInTheDocument()
    expect(screen.getAllByText(/Start Free/i).length).toBeGreaterThan(0)
  })

  it('renders landing page content sections', () => {
    renderWithProviders(<LandingPage />)

    // Pain Section / Features / CTA
    expect(screen.getByText(/Your desk is quietly/i)).toBeInTheDocument()
    expect(screen.getAllByText(/Tech Neck/i).length).toBeGreaterThan(0)
    expect(screen.getByText(/Set Your Schedule/i)).toBeInTheDocument()
    expect(screen.getByText(/Do the Exercise/i)).toBeInTheDocument()
  })

  it('wires Pricing link to /pricing and #teams anchor to AudienceSection (#49)', () => {
    const { container } = renderWithProviders(<LandingPage />)

    const pricingLink = screen.getByRole('link', { name: 'Pricing' })
    expect(pricingLink).toHaveAttribute('href', '/pricing')

    const teamsLink = screen.getByRole('link', { name: 'For Teams' })
    expect(teamsLink).toHaveAttribute('href', '#teams')
    expect(container.querySelector('#teams')).toBeInTheDocument()
  })

  it('wires Watch Demo to scroll to #demo and For Teams & Companies CTA button (#49)', () => {
    const { container } = renderWithProviders(<LandingPage />)

    const demoSection = container.querySelector('#demo')
    expect(demoSection).toBeInTheDocument()
    const scrollIntoViewMock = vi.fn()
    if (demoSection) {
      demoSection.scrollIntoView = scrollIntoViewMock
    }

    fireEvent.click(screen.getByRole('button', { name: /Watch Demo/i }))
    expect(scrollIntoViewMock).toHaveBeenCalledWith({ behavior: 'smooth' })

    const teamsCta = screen.getByRole('button', { name: /For Teams & Companies/i })
    expect(teamsCta).toBeInTheDocument()
    fireEvent.click(teamsCta)
  })

  it('renders current year in footer copyright (#49)', () => {
    renderWithProviders(<LandingPage />)
    const year = String(new Date().getFullYear())
    expect(screen.getByText(new RegExp(`© ${year} MicroMove`))).toBeInTheDocument()
  })
})
