import React, { useState, useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from './components/ui/card';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const AccorInteractiveAnalyzer = () => {
  // Default delivery metrics - editable
  const [deliveryMetrics, setDeliveryMetrics] = useState({
    'Contract Won to Decision Delivery': { mean: 219.4, p50: 201, p15: 113.3, p30: 226.6 },
    'RDC to Decision Delivery': { mean: 77.9, p50: 61, p15: 49.3, p30: 98.6 },
    'Ready to Schedule to Decision Delivery': { mean: 116.2, p50: 97, p15: 62.4, p30: 124.8 },
    'System Access to Decision Delivery': { mean: 85.7, p50: 64, p15: 61.1, p30: 122.2 },
    'Training Complete to Decision Delivery': { mean: 50.6, p50: 33, p15: 50.3, p30: 100.6 }
  });

  // Pipeline data with milestone information - editable
  const [pipelineData, setPipelineData] = useState({
    'Contract Won to Decision Delivery': 82,
    'RDC to Decision Delivery': 46,
    'Ready to Schedule to Decision Delivery': 58,
    'System Access to Decision Delivery': 90,
    'Training Complete to Decision Delivery': 136
  });

  const [startDate, setStartDate] = useState('2025-08-01');

  // Helper function to add days to date and format as month-year
  const addDaysToDate = (dateStr, days) => {
    const date = new Date(dateStr);
    date.setDate(date.getDate() + Math.round(days));
    return date;
  };

  const formatMonthYear = (date) => {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const month = monthNames[date.getMonth()];
    const year = date.getFullYear().toString().slice(-2);
    return `${month}-${year}`;
  };

  // Calculate delivery schedule with milestone grouping
  const deliverySchedule = useMemo(() => {
    const schedule = {};
    const deliveryDetails = [];
    const milestoneGroups = {};

    Object.entries(pipelineData).forEach(([milestone, totalProperties]) => {
      if (totalProperties > 0) {
        const metrics = deliveryMetrics[milestone];
        const milestoneShort = milestone.replace(' to Decision Delivery', '');
        
        // Calculate property distribution based on completion sequence
        const p50Properties = Math.round(totalProperties * 0.50); // First 50% complete
        const p15Properties = Math.round(totalProperties * 0.15); // Next 15% complete
        const p30Properties = totalProperties - p50Properties - p15Properties; // Final 30% complete
        
        // Calculate CUMULATIVE delivery dates
        const distributions = [
          { 
            sequence: '1st (50%)', 
            properties: p50Properties, 
            days: metrics.p50, // Base days
            color: '#4CAF50' 
          },
          { 
            sequence: '2nd (15%)', 
            properties: p15Properties, 
            days: metrics.p50 + metrics.p15, // Base + 15% additional days
            color: '#FF9800'
          },
          { 
            sequence: '3rd (30%)', 
            properties: p30Properties, 
            days: metrics.p50 + metrics.p15 + metrics.p30, // Base + 15% + 30% additional days
            color: '#f44336'
          }
        ];

        const milestoneDetails = [];
        let milestoneTotal = 0;

        distributions.forEach(({ sequence, properties, days, color }) => {
          if (properties > 0) {
            const deliveryDate = addDaysToDate(startDate, days);
            const deliveryMonth = formatMonthYear(deliveryDate);
            
            // Add to schedule
            if (!schedule[deliveryMonth]) {
              schedule[deliveryMonth] = 0;
            }
            schedule[deliveryMonth] += properties;
            milestoneTotal += properties;

            // Store details for display
            const detail = {
              milestone: milestoneShort,
              sequence,
              propertyCount: properties,
              deliveryDays: Math.round(days),
              deliveryMonth,
              deliveryDate: deliveryDate.toLocaleDateString(),
              color
            };
            
            milestoneDetails.push(detail);
            deliveryDetails.push(detail);
          }
        });

        // Add milestone summary
        milestoneGroups[milestoneShort] = {
          details: milestoneDetails,
          total: milestoneTotal
        };
      }
    });

    // Sort details by delivery date
    deliveryDetails.sort((a, b) => new Date(a.deliveryDate) - new Date(b.deliveryDate));

    return { schedule, details: deliveryDetails, milestoneGroups };
  }, [pipelineData, deliveryMetrics, startDate]);

  // Calculate monthly capacity with cumulative totals
  const monthlyCapacityAnalysis = useMemo(() => {
    const { schedule } = deliverySchedule;
    const analysis = [];
    
    // Get all months with deliveries and sort them
    const deliveryMonths = Object.keys(schedule).sort((a, b) => {
      const dateA = new Date(`01-${a}`);
      const dateB = new Date(`01-${b}`);
      return dateA - dateB;
    });

    let cumulativeTotal = 0;

    deliveryMonths.forEach(month => {
      const deliveries = schedule[month] || 0;
      cumulativeTotal += deliveries;
      
      analysis.push({
        month,
        deliveries,
        cumulativeTotal,
        isActive: deliveries > 0
      });
    });

    return analysis;
  }, [deliverySchedule]);

  // Calculate risk analysis
  const riskAnalysis = useMemo(() => {
    const risks = {};
    Object.entries(deliveryMetrics).forEach(([milestone, metrics]) => {
      const totalDeliveryTime = metrics.p50 + metrics.p15 + metrics.p30;
      const variationRisk = ((totalDeliveryTime - metrics.p50) / metrics.p50) * 100;
      risks[milestone] = {
        variationRisk: Math.round(variationRisk * 10) / 10,
        riskLevel: variationRisk > 100 ? 'High' : variationRisk > 50 ? 'Medium' : 'Low',
        totalDays: Math.round(totalDeliveryTime)
      };
    });
    return risks;
  }, [deliveryMetrics]);

  // Prepare chart data
  const pipelineChartData = Object.entries(pipelineData).map(([milestone, count]) => ({
    milestone: milestone.replace(' to Decision Delivery', ''),
    properties: count,
    baseDays: deliveryMetrics[milestone].p50,
    totalDays: deliveryMetrics[milestone].p50 + deliveryMetrics[milestone].p15 + deliveryMetrics[milestone].p30
  }));

  const deliveryMetricsChartData = Object.entries(deliveryMetrics).map(([milestone, metrics]) => ({
    milestone: milestone.replace(' to Decision Delivery', ''),
    'Base (50%)': metrics.p50,
    'Additional 15%': metrics.p15,
    'Additional 30%': metrics.p30,
    'Total Days': metrics.p50 + metrics.p15 + metrics.p30
  }));

  const capacityChartData = monthlyCapacityAnalysis.map(item => ({
    month: item.month,
    deliveries: item.deliveries
  }));

  // Colors for charts
  const COLORS = ['#4CAF50', '#FF9800', '#f44336', '#2196F3', '#9C27B0'];

  // Update functions
  const updateDeliveryMetric = (milestone, field, value) => {
    setDeliveryMetrics(prev => ({
      ...prev,
      [milestone]: {
        ...prev[milestone],
        [field]: parseFloat(value) || 0
      }
    }));
  };

  const updatePipelineValue = (milestone, value) => {
    setPipelineData(prev => ({
      ...prev,
      [milestone]: parseInt(value) || 0
    }));
  };

  // Calculate totals
  const totalPipeline = Object.values(pipelineData).reduce((sum, count) => sum + count, 0);
  const totalDeliveries = Object.values(deliverySchedule.schedule).reduce((sum, count) => sum + count, 0);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-800 mb-2">Property Delivery Schedule Analyzer</h1>
        <p className="text-gray-600">Cumulative delivery timeline based on milestone completion sequence</p>
      </div>

      {/* Configuration Panel */}
      <Card>
        <CardHeader>
          <CardTitle>Configuration</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-1 gap-4 mb-6">
            <div>
              <label className="block text-sm font-medium mb-2">Start Date (Base for Calculations)</label>
              <input 
                type="date" 
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full p-2 border rounded"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Pipeline Properties by Milestone - Table Format */}
      <Card>
        <CardHeader>
          <CardTitle>Pipeline Properties by Current Milestone</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse border border-gray-300">
              <thead>
                <tr className="bg-gray-50">
                  <th className="border border-gray-300 p-3 text-left">Milestone</th>
                  <th className="border border-gray-300 p-3 text-center">Properties Count</th>
                  <th className="border border-gray-300 p-3 text-center">Base Days (50%)</th>
                  <th className="border border-gray-300 p-3 text-center">Total Days</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(pipelineData).map(([milestone, count]) => (
                  <tr key={milestone} className="hover:bg-gray-50">
                    <td className="border border-gray-300 p-3 font-medium">
                      {milestone.replace(' to Decision Delivery', '')}
                    </td>
                    <td className="border border-gray-300 p-3 text-center">
                      <input
                        type="number"
                        value={count}
                        onChange={(e) => updatePipelineValue(milestone, e.target.value)}
                        className="w-20 p-2 border rounded text-center text-lg font-semibold"
                        min="0"
                      />
                    </td>
                    <td className="border border-gray-300 p-3 text-center font-semibold text-green-600">
                      {Math.round(deliveryMetrics[milestone].p50)}
                    </td>
                    <td className="border border-gray-300 p-3 text-center font-semibold text-blue-600">
                      {Math.round(deliveryMetrics[milestone].p50 + deliveryMetrics[milestone].p15 + deliveryMetrics[milestone].p30)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Delivery Metrics Editor */}
      <Card>
        <CardHeader>
          <CardTitle>Delivery Metrics (Days)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse border border-gray-300">
              <thead>
                <tr className="bg-gray-50">
                  <th className="border border-gray-300 p-2 text-left">Milestone</th>
                  <th className="border border-gray-300 p-2">Mean</th>
                  <th className="border border-gray-300 p-2">50% (Base)</th>
                  <th className="border border-gray-300 p-2">+15% Days</th>
                  <th className="border border-gray-300 p-2">+30% Days</th>
                  <th className="border border-gray-300 p-2">Total Days</th>
                  <th className="border border-gray-300 p-2">Risk Level</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(deliveryMetrics).map(([milestone, metrics]) => (
                  <tr key={milestone}>
                    <td className="border border-gray-300 p-2 font-medium">
                      {milestone.replace(' to Decision Delivery', '')}
                    </td>
                    <td className="border border-gray-300 p-2">
                      <input
                        type="number"
                        step="0.1"
                        value={metrics.mean}
                        onChange={(e) => updateDeliveryMetric(milestone, 'mean', e.target.value)}
                        className="w-full p-1 border rounded text-center"
                      />
                    </td>
                    <td className="border border-gray-300 p-2">
                      <input
                        type="number"
                        step="0.1"
                        value={metrics.p50}
                        onChange={(e) => updateDeliveryMetric(milestone, 'p50', e.target.value)}
                        className="w-full p-1 border rounded text-center bg-green-50"
                      />
                    </td>
                    <td className="border border-gray-300 p-2">
                      <input
                        type="number"
                        step="0.1"
                        value={metrics.p15}
                        onChange={(e) => updateDeliveryMetric(milestone, 'p15', e.target.value)}
                        className="w-full p-1 border rounded text-center bg-orange-50"
                      />
                    </td>
                    <td className="border border-gray-300 p-2">
                      <input
                        type="number"
                        step="0.1"
                        value={metrics.p30}
                        onChange={(e) => updateDeliveryMetric(milestone, 'p30', e.target.value)}
                        className="w-full p-1 border rounded text-center bg-red-50"
                      />
                    </td>
                    <td className="border border-gray-300 p-2 text-center font-semibold bg-gray-100">
                      {Math.round(metrics.p50 + metrics.p15 + metrics.p30)}
                    </td>
                    <td className="border border-gray-300 p-2 text-center">
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${
                        riskAnalysis[milestone]?.riskLevel === 'High' ? 'bg-red-100 text-red-800' :
                        riskAnalysis[milestone]?.riskLevel === 'Medium' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                        {riskAnalysis[milestone]?.riskLevel}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Delivery Schedule Results - Table Format */}
      <Card>
        <CardHeader>
          <CardTitle>Delivery Details by Milestone & Completion Sequence</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="mb-4 p-4 bg-blue-50 rounded">
            <h4 className="font-semibold text-blue-800 mb-2">
              Cumulative delivery timeline from {new Date(startDate).toLocaleDateString()}
            </h4>
            <div className="text-sm text-blue-600">
              <p>• <span className="w-3 h-3 inline-block bg-green-500 mr-2"></span>50% complete first at base days</p>
              <p>• <span className="w-3 h-3 inline-block bg-orange-500 mr-2"></span>15% complete next at base + additional days</p>
              <p>• <span className="w-3 h-3 inline-block bg-red-500 mr-2"></span>30% complete last at base + 15% + 30% days</p>
            </div>
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full border-collapse border border-gray-300">
              <thead>
                <tr className="bg-gray-50">
                  <th className="border border-gray-300 p-3 text-left">Milestone</th>
                  <th className="border border-gray-300 p-3">Completion Sequence</th>
                  <th className="border border-gray-300 p-3">Properties</th>
                  <th className="border border-gray-300 p-3">Delivery Days</th>
                  <th className="border border-gray-300 p-3">Delivery Month</th>
                  <th className="border border-gray-300 p-3">Delivery Date</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(deliverySchedule.milestoneGroups).map(([milestone, group]) => (
                  <React.Fragment key={milestone}>
                    {group.details.map((detail, index) => (
                      <tr key={`${milestone}-${index}`} className="hover:bg-gray-50">
                        <td className="border border-gray-300 p-3 font-medium">
                          {index === 0 ? detail.milestone : ''}
                        </td>
                        <td className="border border-gray-300 p-3 text-center">
                          <span 
                            className="px-3 py-1 rounded text-white font-semibold text-sm"
                            style={{ backgroundColor: detail.color }}
                          >
                            {detail.sequence}
                          </span>
                        </td>
                        <td className="border border-gray-300 p-3 text-center font-semibold text-blue-600">
                          {detail.propertyCount}
                        </td>
                        <td className="border border-gray-300 p-3 text-center">
                          {detail.deliveryDays}
                        </td>
                        <td className="border border-gray-300 p-3 text-center font-semibold">
                          {detail.deliveryMonth}
                        </td>
                        <td className="border border-gray-300 p-3 text-center text-sm">
                          {detail.deliveryDate}
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-blue-50">
                      <td className="border border-gray-300 p-2 font-bold text-blue-800">
                        {milestone} Total
                      </td>
                      <td className="border border-gray-300 p-2 text-center text-blue-700 font-semibold">
                        All Phases
                      </td>
                      <td className="border border-gray-300 p-2 text-center font-bold text-blue-800">
                        {group.total}
                      </td>
                      <td className="border border-gray-300 p-2 text-center text-blue-700">
                        -
                      </td>
                      <td className="border border-gray-300 p-2 text-center text-blue-700">
                        Various
                      </td>
                      <td className="border border-gray-300 p-2 text-center text-blue-700">
                        -
                      </td>
                    </tr>
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-6">
            <h4 className="font-semibold mb-3">Monthly Delivery Summary</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2 mb-4">
              {monthlyCapacityAnalysis.map((item, index) => (
                <div key={index} className="bg-green-50 p-3 rounded text-center border">
                  <div className="font-semibold text-green-800">{item.month}</div>
                  <div className="text-green-600 font-bold text-lg">{item.deliveries}</div>
                  <div className="text-xs text-green-600">properties</div>
                </div>
              ))}
            </div>

            <h4 className="font-semibold mb-3">Final Monthly Totals (Cumulative)</h4>
            <div className="overflow-x-auto">
              <table className="min-w-full border-collapse border border-gray-300">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="border border-gray-300 p-3 text-center">Month</th>
                    <th className="border border-gray-300 p-3 text-center">Monthly Properties</th>
                    <th className="border border-gray-300 p-3 text-center">Cumulative Total</th>
                  </tr>
                </thead>
                <tbody>
                  {monthlyCapacityAnalysis.map((item, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="border border-gray-300 p-3 text-center font-semibold">
                        {item.month}
                      </td>
                      <td className="border border-gray-300 p-3 text-center font-bold text-green-600">
                        {item.deliveries}
                      </td>
                      <td className="border border-gray-300 p-3 text-center font-bold text-blue-600 text-lg">
                        {item.cumulativeTotal}
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-blue-50 font-bold">
                    <td className="border border-gray-300 p-3 text-center text-blue-800">
                      FINAL TOTAL
                    </td>
                    <td className="border border-gray-300 p-3 text-center text-blue-800">
                      -
                    </td>
                    <td className="border border-gray-300 p-3 text-center text-blue-800 text-xl">
                      {monthlyCapacityAnalysis.length > 0 ? monthlyCapacityAnalysis[monthlyCapacityAnalysis.length - 1].cumulativeTotal : 0}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Monthly Delivery Schedule</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={capacityChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="month" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="deliveries" fill="#4CAF50" name="Properties Delivered" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Summary Statistics</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-blue-50 p-4 rounded text-center">
                <h3 className="font-semibold text-blue-800">Total Pipeline</h3>
                <p className="text-2xl font-bold text-blue-600">{totalPipeline}</p>
                <p className="text-sm text-blue-600">Properties</p>
              </div>
              <div className="bg-green-50 p-4 rounded text-center">
                <h3 className="font-semibold text-green-800">Delivery Months</h3>
                <p className="text-2xl font-bold text-green-600">{monthlyCapacityAnalysis.length}</p>
                <p className="text-sm text-green-600">Active Months</p>
              </div>
              <div className="bg-yellow-50 p-4 rounded text-center">
                <h3 className="font-semibold text-yellow-800">Peak Month</h3>
                <p className="text-lg font-bold text-yellow-600">
                  {monthlyCapacityAnalysis.reduce((max, curr) => 
                    curr.deliveries > max.deliveries ? curr : max, 
                    { month: 'None', deliveries: 0 }
                  ).month}
                </p>
                <p className="text-sm text-yellow-600">
                  {Math.max(...monthlyCapacityAnalysis.map(m => m.deliveries), 0)} properties
                </p>
              </div>
              <div className="bg-red-50 p-4 rounded text-center">
                <h3 className="font-semibold text-red-800">High Risk</h3>
                <p className="text-2xl font-bold text-red-600">
                  {Object.values(riskAnalysis).filter(risk => risk.riskLevel === 'High').length}
                </p>
                <p className="text-sm text-red-600">Milestones</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default AccorInteractiveAnalyzer;