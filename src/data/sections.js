import {
  BookOpen,
  Brain,
  CalendarCheck,
  Eye,
  Settings,
} from 'lucide-react'

export const sections = [
  {
    path: '/concepts',
    title: 'Concepts',
    shortTitle: 'Concepts',
    description: 'Build and organize your important mathematical concepts.',
    icon: Brain,
  },
  {
    path: '/questions',
    title: 'Q&A',
    shortTitle: 'Q&A',
    description: 'Practice questions and keep their answers together.',
    icon: BookOpen,
  },
  {
    path: '/observation',
    title: 'Observation',
    shortTitle: 'Observation',
    description: 'Keep special observations and important copied cards.',
    icon: Eye,
  },
  {
    path: '/review',
    title: "Today's Review",
    shortTitle: 'Review',
    description: 'Review cards that are due today and maintain your progress.',
    icon: CalendarCheck,
  },
  {
    path: '/settings',
    title: 'Settings',
    shortTitle: 'Settings',
    description: 'Manage your theme, repetition intervals, storage, and account.',
    icon: Settings,
  },
]