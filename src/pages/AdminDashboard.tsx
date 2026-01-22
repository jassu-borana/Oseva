import { Link, Navigate } from 'react-router-dom';
import { ArrowLeft, ArrowUp, CheckCircle, Clock, AlertTriangle, Shield, TrendingUp, Calendar, BarChart3, User, Phone, Download, MapPin } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { useUserRole } from '@/hooks/useUserRole';
import { useAdminComplaints } from '@/hooks/useAdminComplaints';
import { useStatistics } from '@/hooks/useStatistics';
import { SECTOR_INFO, STATUS_INFO, ComplaintStatus } from '@/types/complaint';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, Legend } from 'recharts';
import { toast } from 'sonner';

const ESCALATION_LABELS: Record<number, string> = {
  1: 'Local Officer',
  2: 'District Level',
  3: 'State Level',
  4: 'Central Level',
};

const COLORS = ['#f59e0b', '#3b82f6', '#f97316', '#22c55e'];

export default function AdminDashboard() {
  const { user, loading: authLoading } = useAuth();
  const { isAdmin, loading: roleLoading } = useUserRole();
  const { complaints, loading, updateComplaintStatus, escalateComplaint } = useAdminComplaints();
  const { stats: backendStats, loading: statsLoading } = useStatistics();
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | 'all'>('all');
  const [activeTab, setActiveTab] = useState('overview');

  if (authLoading || roleLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md">
          <CardContent className="pt-6 text-center">
            <Shield className="w-12 h-12 text-destructive mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
            <p className="text-muted-foreground mb-4">You don't have admin privileges.</p>
            <Button asChild>
              <Link to="/">Go Home</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const filteredComplaints = statusFilter === 'all' 
    ? complaints 
    : complaints.filter(c => c.status === statusFilter);

  // Use backend stats if available, otherwise calculate from local data
  const stats = backendStats ? {
    total: backendStats.total,
    pending: backendStats.pending,
    inProgress: backendStats.in_progress,
    escalated: backendStats.escalated,
    resolved: backendStats.resolved,
  } : {
    total: complaints.length,
    pending: complaints.filter(c => c.status === 'pending').length,
    inProgress: complaints.filter(c => c.status === 'in_progress').length,
    escalated: complaints.filter(c => c.status === 'escalated').length,
    resolved: complaints.filter(c => c.status === 'resolved').length,
  };

  const statusChartData = [
    { name: 'Pending', value: stats.pending },
    { name: 'In Progress', value: stats.inProgress },
    { name: 'Escalated', value: stats.escalated },
    { name: 'Resolved', value: stats.resolved },
  ];

  const sectorChartData = backendStats ? Object.entries(backendStats.bySector).map(([sector, count]) => ({
    name: SECTOR_INFO[sector as keyof typeof SECTOR_INFO]?.label || sector,
    count: count as number,
  })).slice(0, 6) : [];

  const cityChartData = backendStats ? Object.entries(backendStats.byCity).map(([city, count]) => ({
    name: city || 'Unknown',
    count: count as number,
  })).sort((a, b) => b.count - a.count).slice(0, 8) : [];

  // Export complaints to CSV
  const exportToCSV = () => {
    const headers = ['ID', 'Title', 'Description', 'Sector', 'City', 'State', 'Status', 'Escalation Level', 'Mobile Number', 'Created At', 'Resolved At', 'Latitude', 'Longitude'];
    
    const csvData = filteredComplaints.map(c => [
      c.id,
      `"${(c.title || '').replace(/"/g, '""')}"`,
      `"${(c.description || '').replace(/"/g, '""')}"`,
      SECTOR_INFO[c.sector]?.label || c.sector,
      c.city || '',
      c.state || '',
      STATUS_INFO[c.status]?.label || c.status,
      c.escalation_level,
      c.contact_phone || c.user_phone || '',
      new Date(c.created_at).toLocaleString(),
      c.resolved_at ? new Date(c.resolved_at).toLocaleString() : '',
      c.latitude,
      c.longitude
    ]);

    const csvContent = [headers.join(','), ...csvData.map(row => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `complaints_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Export successful!', { description: `${filteredComplaints.length} complaints exported` });
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-50 bg-primary text-primary-foreground p-4">
        <div className="container mx-auto flex items-center gap-4">
          <Button asChild variant="ghost" size="icon" className="text-primary-foreground hover:bg-primary-foreground/10">
            <Link to="/"><ArrowLeft className="w-5 h-5" /></Link>
          </Button>
          <h1 className="font-display font-semibold text-lg">Admin Dashboard</h1>
          <Badge variant="secondary" className="ml-auto">Admin</Badge>
        </div>
      </header>

      <div className="container mx-auto p-4 space-y-6">
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-2 md:w-[400px]">
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" /> Overview
            </TabsTrigger>
            <TabsTrigger value="complaints" className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" /> Complaints
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6 mt-6">
            {/* Quick Stats */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">Total</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats.total}</div>
                  {backendStats && (
                    <p className="text-xs text-muted-foreground mt-1">
                      +{backendStats.today} today
                    </p>
                  )}
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <Clock className="w-4 h-4" /> Pending
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-yellow-600">{stats.pending}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground">In Progress</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-blue-600">{stats.inProgress}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <AlertTriangle className="w-4 h-4" /> Escalated
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-orange-600">{stats.escalated}</div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-1">
                    <CheckCircle className="w-4 h-4" /> Resolved
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">{stats.resolved}</div>
                </CardContent>
              </Card>
            </div>

            {/* Resolution Rate & Time */}
            {backendStats && (
              <div className="grid md:grid-cols-3 gap-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Resolution Rate</CardTitle>
                    <CardDescription>Overall complaint resolution</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold text-green-600 mb-2">
                      {backendStats.resolutionRate}%
                    </div>
                    <Progress value={backendStats.resolutionRate} className="h-2" />
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Avg Resolution Time</CardTitle>
                    <CardDescription>Time to resolve complaints</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="text-3xl font-bold">
                      {backendStats.avgResolutionTime}h
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">hours on average</p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">This Week</CardTitle>
                    <CardDescription>New complaints this week</CardDescription>
                  </CardHeader>
                  <CardContent className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-muted-foreground" />
                    <div className="text-3xl font-bold">{backendStats.thisWeek}</div>
                  </CardContent>
                </Card>
              </div>
            )}

            {/* Charts */}
            <div className="grid md:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Status Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  {statsLoading ? (
                    <Skeleton className="h-[200px] w-full" />
                  ) : (
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie
                          data={statusChartData}
                          cx="50%"
                          cy="50%"
                          innerRadius={40}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {statusChartData.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                  <div className="flex flex-wrap justify-center gap-4 mt-4">
                    {statusChartData.map((item, index) => (
                      <div key={item.name} className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index] }} />
                        <span className="text-sm text-muted-foreground">{item.name}: {item.value}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">By Sector</CardTitle>
                </CardHeader>
                <CardContent>
                  {statsLoading ? (
                    <Skeleton className="h-[200px] w-full" />
                  ) : (
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={sectorChartData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="count" fill="hsl(var(--primary))" />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* City Distribution Chart */}
            {backendStats && cityChartData.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <MapPin className="w-4 h-4" /> City-wise Complaints
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={cityChartData} layout="vertical">
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis type="number" />
                      <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={100} />
                      <Tooltip />
                      <Bar dataKey="count" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="complaints" className="space-y-6 mt-6">
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-4">
                <span className="text-sm text-muted-foreground">Filter by status:</span>
                <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as ComplaintStatus | 'all')}>
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="in_progress">In Progress</SelectItem>
                    <SelectItem value="escalated">Escalated</SelectItem>
                    <SelectItem value="resolved">Resolved</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <Button onClick={exportToCSV} variant="outline" className="gap-2">
                <Download className="w-4 h-4" />
                Export CSV ({filteredComplaints.length})
              </Button>
            </div>

            <Card>
              <CardContent className="p-0">
                {loading ? (
                  <div className="p-4 space-y-4">
                    {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
                  </div>
                ) : filteredComplaints.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground">
                    No complaints found
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Title</TableHead>
                        <TableHead>
                          <div className="flex items-center gap-1">
                            <Phone className="w-4 h-4" />
                            Mobile Number
                          </div>
                        </TableHead>
                        <TableHead>Location</TableHead>
                        <TableHead>Sector</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Level</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredComplaints.map((complaint) => (
                        <TableRow key={complaint.id}>
                          <TableCell className="font-medium max-w-[200px] truncate">
                            {complaint.title}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2 text-sm font-medium text-primary">
                              <Phone className="w-4 h-4" />
                              <a 
                                href={`tel:${complaint.contact_phone || complaint.user_phone}`}
                                className="hover:underline"
                              >
                                {complaint.contact_phone || complaint.user_phone || 'N/A'}
                              </a>
                            </div>
                            {complaint.user_name && (
                              <div className="text-xs text-muted-foreground mt-1">
                                {complaint.user_name}
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              <a
                                href={`https://www.google.com/maps?q=${complaint.latitude},${complaint.longitude}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center gap-1 text-sm text-primary hover:underline font-medium"
                              >
                                <MapPin className="w-4 h-4" />
                                {complaint.city || 'View on Map'}
                              </a>
                              {complaint.address && (
                                <div className="text-xs text-muted-foreground max-w-[150px] truncate" title={complaint.address}>
                                  {complaint.address}
                                </div>
                              )}
                              <a
                                href={`https://www.google.com/maps/dir/?api=1&destination=${complaint.latitude},${complaint.longitude}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs bg-primary text-primary-foreground px-2 py-1 rounded hover:bg-primary/90 transition-colors"
                              >
                                🚔 Navigate Now
                              </a>
                            </div>
                          </TableCell>
                          <TableCell>
                            <span className="flex items-center gap-1">
                              {SECTOR_INFO[complaint.sector]?.icon}
                              <span className="hidden md:inline text-sm">
                                {SECTOR_INFO[complaint.sector]?.label}
                              </span>
                            </span>
                          </TableCell>
                          <TableCell className="text-sm">{complaint.city || '-'}</TableCell>
                          <TableCell>
                            <Badge 
                              variant="outline"
                              className={STATUS_INFO[complaint.status]?.className}
                            >
                              {STATUS_INFO[complaint.status]?.label}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant="secondary">
                              L{complaint.escalation_level}
                            </Badge>
                            <span className="text-xs text-muted-foreground ml-1 hidden lg:inline">
                              {ESCALATION_LABELS[complaint.escalation_level]}
                            </span>
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {new Date(complaint.created_at).toLocaleDateString()}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              {complaint.status !== 'resolved' && (
                                <>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => escalateComplaint(complaint.id, complaint.escalation_level)}
                                    disabled={complaint.escalation_level >= 4}
                                    title="Escalate"
                                  >
                                    <ArrowUp className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="default"
                                    onClick={() => updateComplaintStatus(complaint.id, 'resolved')}
                                  >
                                    <CheckCircle className="w-4 h-4 mr-1" />
                                    Resolve
                                  </Button>
                                </>
                              )}
                              {complaint.status === 'resolved' && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => updateComplaintStatus(complaint.id, 'pending')}
                                >
                                  Reopen
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
