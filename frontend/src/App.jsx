import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { Bell, Bike, ChevronRight, HeartHandshake, Leaf, LogOut, MapPin, Menu, PackageCheck, Scale, Search, ShieldCheck, Utensils, X } from 'lucide-react';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import { BarChart, Bar, PieChart, Pie, Cell, ResponsiveContainer, XAxis, Tooltip } from 'recharts';
import { io } from 'socket.io-client';
import api from './services/api';
import { useAuth } from './context/AuthContext.jsx';

function Logo() {
  return <button className="brand" onClick={() => window.scrollTo({top:0,behavior:'smooth'})}><span className="brand-mark"><Leaf size={20} /></span><span>SharePlate</span></button>;
}

function Header({ dashboard = false }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  useEffect(() => {
    if (!user) return;
    api.get('/notifications').then(({data}) => setNotifications(data)).catch(() => {});
    const socket = io(import.meta.env.VITE_API_URL?.replace('/api','') || 'http://localhost:5001');
    socket.emit('join', user.id);
    socket.on('notification', (item) => setNotifications((old) => [item, ...old]));
    return () => socket.disconnect();
  }, [user]);
  const unread = notifications.filter(n => !n.isRead).length;
  return <header className={dashboard ? 'dash-header' : 'nav'}>
    <Logo />
    {!dashboard && <nav className={open ? 'nav-links open' : 'nav-links'}>
      <a href="#about" onClick={() => setOpen(false)}>About</a><a href="#how" onClick={() => setOpen(false)}>How It Works</a><a href="#food" onClick={() => setOpen(false)}>Available Food</a>
      {user ? <button className="btn small" onClick={() => navigate(`/dashboard/${user.role.toLowerCase()}`)}>My Dashboard</button> : <><button className="text-btn" onClick={() => navigate('/login')}>Login</button><button className="btn small" onClick={() => navigate('/register')}>Get Started</button></>}
    </nav>}
    {dashboard && user && <div className="header-actions">
      <button className="icon-btn" title="Notifications"><Bell size={19}/>{unread > 0 && <span className="badge">{unread}</span>}</button>
      <button className="profile" onClick={logout}><span>{user.name?.[0] || 'U'}</span><b>{user.name}</b><LogOut size={15}/></button>
    </div>}
    {!dashboard && <button className="menu-btn" onClick={() => setOpen(!open)}>{open ? <X/> : <Menu/>}</button>}
  </header>;
}

function Landing() {
  const navigate = useNavigate();
  const [foods, setFoods] = useState([]);
  const [stats, setStats] = useState(null);
  const [foodsLoading, setFoodsLoading] = useState(true);
  const [foodsError, setFoodsError] = useState(false);
  const [foodWeight, setFoodWeight] = useState('');
  const estimatedMeals = foodWeight === '' ? null : Math.floor(Math.round(Number(foodWeight) * 1000) / 400);
  useEffect(() => {
    api.get('/donations/public')
      .then(({data}) => setFoods(data))
      .catch(() => setFoodsError(true))
      .finally(() => setFoodsLoading(false));
    api.get('/stats').then(({data}) => setStats(data)).catch(() => setStats(null));
  }, []);
  return <>
    <Header />
    <main>
      <section className="hero-section">
        <div className="hero-copy">
          <span className="eyebrow"><Leaf size={15}/> Fighting hunger, together</span>
          <h1>Good Food Deserves<br/><em>a Second Chance.</em></h1>
          <p>Connect surplus food with people who need it. Reduce food waste, support communities, and make every meal count.</p>
          <div className="hero-actions"><button className="btn" onClick={() => navigate('/register?role=DONOR')}>Donate Food <ChevronRight size={17}/></button><button className="btn outline" onClick={() => document.querySelector('#food')?.scrollIntoView({behavior:'smooth'})}>Find Food</button></div>
          <div className="trust"><span className="trust-icon"><HeartHandshake size={20}/></span><div><b>For local communities</b><small>Connecting donors, NGOs, and volunteers</small></div></div>
        </div>
        <div className="hero-art">
          <div className="lime-orbit"></div>
          <img src="https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=900&q=85" alt="Indian vegetarian thali"/>
          <div className="float-card rescue"><span className="float-icon"><HeartHandshake/></span><div><b>Share food, spread hope</b><small>Good food deserves another table</small></div></div>
        </div>
      </section>
      <section className="stats-strip">
        {[[stats?.donations,'Food donations'],[stats?.completed,'Completed donations'],[stats?.donors,'Registered donors'],[stats?.ngos,'Partner NGOs']].map(([n,l]) => <div key={l}><b>{n == null ? '—' : n.toLocaleString()}</b><span>{l}</span></div>)}
      </section>
      <section className="section" id="how"><span className="eyebrow">Simple &amp; impactful</span><h2>From surplus to support in three steps</h2><div className="steps">
        {[['01','Donate Surplus Food','Share your food details and pickup location.','Package'],['02','Connect Nearby','NGOs discover and reserve your donation.','HeartHandshake'],['03','Deliver with Care','Volunteers ensure safe delivery to those in need.','Bike']].map(([n,t,d,icon]) => <article key={n}><span className="step-num">{n}</span><div className="step-icon">{icon==='Bike'?<Bike/>:icon==='HeartHandshake'?<HeartHandshake/>:<PackageCheck/>}</div><h3>{t}</h3><p>{d}</p></article>)}
      </div></section>
      <section className="section" id="about"><div className="about-grid"><img src="https://images.unsplash.com/photo-1593113646773-028c64a8f1b8?auto=format&fit=crop&w=900&q=80" alt="Volunteers"/><div><span className="eyebrow">Our purpose</span><h2>Every meal matters. Every person counts.</h2><p>SharePlate turns extra food into hope. We connect verified donors with local NGOs and caring volunteers through one simple, transparent platform.</p><div className="impact-pill"><ShieldCheck/><div><b>Safe &amp; accountable</b><small>Every donation is tracked from pickup to delivery.</small></div></div></div></div></section>
      <section className="section estimate-section" aria-labelledby="estimate-heading">
        <div className="estimate-copy"><span className="eyebrow"><Scale size={15}/> Plan your donation</span><h2 id="estimate-heading">A little extra can go a long way.</h2><p>Estimate how many meal portions your surplus might provide. Use this as a planning guide, not an impact claim.</p></div>
        <div className="estimate-card">
          <label htmlFor="food-weight">Surplus food weight</label>
          <div className="weight-input"><input id="food-weight" type="number" min="0.1" step="0.1" placeholder="Enter kilograms" value={foodWeight} onChange={(event) => setFoodWeight(event.target.value)}/><span>kg</span></div>
          <div className="estimate-result"><span>Estimated portions</span><b>{estimatedMeals === null ? '—' : estimatedMeals}</b></div>
          <small>Estimate uses 0.4 kg per portion. Actual servings vary by food type and serving size.</small>
          <button className="btn estimate-cta" onClick={() => navigate('/register?role=DONOR')}>Share surplus food <ChevronRight size={16}/></button>
        </div>
      </section>
      <section className="section food-section" id="food"><div className="section-heading"><div><span className="eyebrow">Available near you</span><h2>Fresh opportunities to help</h2></div><button className="btn outline" onClick={() => navigate('/login')}>View all <ChevronRight size={16}/></button></div><div className="food-grid">{foods.slice(0,3).map(food => <article className="food-card" key={food._id}>
        <div className="food-image">{food.image ? <img src={food.image} alt={food.foodName}/> : <div className="image-placeholder"><Utensils/><span>Photo not provided</span></div>}<span className="category">{food.category}</span></div>
        <div className="food-body"><h3>{food.foodName}</h3><p><MapPin size={15}/>{food.pickupAddress}</p><div className="food-meta"><span><b>{food.quantity} {food.unit}</b><small>Available</small></span><span><b>{Math.max(1,Math.round((new Date(food.expiryTime)-Date.now())/3600000))}h</b><small>Until expiry</small></span></div><button className="btn card-btn" onClick={() => navigate('/login')}>Reserve Food</button></div>
      </article>)}</div>{foodsLoading&&<div className="empty food-empty"><p>Loading available donations…</p></div>}{foodsError&&<div className="empty food-empty"><Utensils/><h3>Donations are temporarily unavailable</h3><p>Please try again shortly.</p></div>}{!foodsLoading&&!foodsError&&foods.length===0&&<div className="empty food-empty"><Utensils/><h3>No food donations available yet</h3><p>New donations will appear here when someone shares surplus food.</p></div>}</section>
      <section className="cta"><div><span className="eyebrow light">Make a difference today</span><h2>Turn your surplus into someone’s smile.</h2></div><button className="btn cream" onClick={() => navigate('/register')}>Join SharePlate <ChevronRight size={17}/></button></section>
    </main>
    <footer><div className="footer-brand"><Logo/><p>Good food belongs at the table, not in the bin.</p></div><div><b>Explore</b><a href="#about">About</a><a href="#how">How it works</a></div><div><b>For partners</b><button onClick={()=>navigate('/register?role=DONOR')}>Become a donor</button><button onClick={()=>navigate('/register?role=NGO')}>Register NGO</button></div></footer>
  </>;
}

function AuthPage({ mode }) {
  const { login, register, user } = useAuth();
  const navigate = useNavigate();
  const roleFromUrl = new URLSearchParams(window.location.search).get('role');
  const [form, setForm] = useState({ name:'',email:'',phone:'',password:'',confirmPassword:'',role:roleFromUrl||'DONOR',address:'' });
  const [error,setError]=useState('');
  const [submitting,setSubmitting]=useState(false);
  if (user) return <Navigate to={`/dashboard/${user.role.toLowerCase()}`}/>;
  const submit = async e => { e.preventDefault(); setError(''); setSubmitting(true); try { const u = mode==='login'?await login(form.email,form.password):await register(form); navigate(`/dashboard/${u.role.toLowerCase()}`); } catch(err){setError(err.response?.data?.message||'Unable to continue');} finally {setSubmitting(false)} };
  return <div className="auth-page"><div className="auth-visual"><Logo/><div><span className="eyebrow light">Welcome to SharePlate</span><h2>Small acts.<br/>Real impact.</h2><p>Join a community making sure good food reaches people, not landfills.</p></div></div><div className="auth-form-wrap"><button className="back-link" onClick={()=>navigate('/')}>← Back to home</button><form className="auth-form" onSubmit={submit}><h1>{mode==='login'?'Welcome back':'Create your account'}</h1><p>{mode==='login'?'Continue making a difference':'Choose your role and join the movement'}</p>{error&&<div className="error">{error}</div>}
    {mode==='register'&&<><label>Full name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><label>Phone number<input required value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label></>}
    <label>Email address<input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label>
    {mode==='register'&&<label>Address<input value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></label>}
    <label>Password<input type="password" required value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></label>
    {mode==='register'&&<><label>Confirm password<input type="password" required value={form.confirmPassword} onChange={e=>setForm({...form,confirmPassword:e.target.value})}/></label><label>I am joining as<select value={form.role} onChange={e=>setForm({...form,role:e.target.value})}><option value="DONOR">Food Donor</option><option value="NGO">NGO / Receiver</option><option value="VOLUNTEER">Volunteer</option></select></label></>}
    <button className="btn auth-submit" disabled={submitting}>{submitting?(mode==='login'?'Signing in…':'Creating account…'):(mode==='login'?'Log in':'Create account')} {!submitting&&<ChevronRight size={17}/>}</button><p className="switch">{mode==='login'?<>New to SharePlate? <button type="button" onClick={()=>navigate('/register')}>Create account</button></>:<>Already have an account? <button type="button" onClick={()=>navigate('/login')}>Log in</button></>}</p>
  </form></div></div>;
}

function Protected({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="loading">Loading SharePlate...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={`/dashboard/${user.role.toLowerCase()}`} replace />;
  return children;
}

function Sidebar() {
  const { user } = useAuth();
  const navigate=useNavigate();
  const role=user.role.toLowerCase();
  const items={DONOR:[['Overview','donor'],['Add Donation','donor/new']],NGO:[['Overview','ngo'],['Find Food','ngo/find']],VOLUNTEER:[['Overview','volunteer'],['Pickup Tasks','volunteer/tasks']],ADMIN:[['Overview','admin'],['Users','admin/users'],['Analytics','admin/analytics']]};
  return <aside className="sidebar"><Logo/><nav>{items[user.role].map(([label,key])=><button key={key} className={window.location.pathname.includes(key)?'active':''} onClick={()=>navigate(`/dashboard/${key}`)}>{label}</button>)}</nav><div className="sidebar-impact"><Leaf/><b>Small acts, big impact</b><small>Every pickup counts.</small></div></aside>;
}

function DashShell({ children }) {
  return <div className="dashboard"><Sidebar/><div className="dash-main"><Header dashboard/><main>{children}</main></div></div>;
}

function StatCards({ cards }) {
  return <div className="stat-grid">{cards.map(([label,value,icon]) => <article key={label}><div className="stat-icon">{icon}</div><div><span>{label}</span><b>{value}</b></div></article>)}</div>;
}

function DonorDashboard() {
  const [donations,setDonations]=useState([]);
  useEffect(()=>{api.get('/donations').then(({data})=>setDonations(data)).catch(()=>{});},[]);
  const counts={AVAILABLE:0,RESERVED:0,COMPLETED:0};
  donations.forEach(d=>{if(counts[d.status]!=null)counts[d.status]++});
  return <DashShell><div className="page-title"><div><span>Donor workspace</span><h1>Good morning</h1></div><button className="btn" onClick={()=>window.location.assign('/dashboard/donor/new')}>+ Add donation</button></div>
    <StatCards cards={[['Total donations',donations.length,<PackageCheck/>],['Available',counts.AVAILABLE,<Leaf/>],['Reserved',counts.RESERVED,<HeartHandshake/>],['Completed',counts.COMPLETED,<ShieldCheck/>]]}/>
    <section className="panel"><div className="panel-title"><h2>Recent donations</h2></div>{donations.length?<div className="table-wrap"><table><thead><tr><th>Food</th><th>Quantity</th><th>Status</th><th>Expiry</th></tr></thead><tbody>{donations.slice(0,8).map(d=><tr key={d._id}><td><b>{d.foodName}</b><small>{d.category}</small></td><td>{d.quantity} {d.unit}</td><td><span className={`status ${d.status.toLowerCase()}`}>{d.status}</span></td><td>{new Date(d.expiryTime).toLocaleString()}</td></tr>)}</tbody></table></div>:<div className="empty"><PackageCheck/><h3>No donations yet</h3><p>Add your first surplus food donation.</p></div>}</section>
  </DashShell>;
}

function AddDonation() {
  const navigate=useNavigate();
  const [form,setForm]=useState({foodName:'',description:'',category:'Cooked Meal',quantity:'',unit:'plates',preparationTime:'',expiryTime:'',pickupAddress:'',latitude:'12.9716',longitude:'77.5946',image:''});
  const [error,setError]=useState(''); const [success,setSuccess]=useState('');
  const currentDateTime=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,16);
  const handleInvalidDate=event=>{event.preventDefault();setError('Choose both a date and a time for preparation and expiry.');};
  const submit=async e=>{
    e.preventDefault();
    setError('');
    const preparationTime=new Date(form.preparationTime).getTime();
    const expiryTime=new Date(form.expiryTime).getTime();
    const now=Date.now();
    if(!Number.isFinite(preparationTime)||!Number.isFinite(expiryTime)){setError('Choose both a date and a time for preparation and expiry.');return;}
    if(preparationTime>now){setError('Preparation time cannot be in the future.');return;}
    if(expiryTime<=now){setError('Expiry time must be in the future.');return;}
    if(expiryTime<=preparationTime){setError('Expiry time must be later than preparation time.');return;}
    const fd=new FormData();Object.entries(form).forEach(([k,v])=>fd.append(k,v));
    try{await api.post('/donations',fd,{headers:{'Content-Type':'multipart/form-data'}});setSuccess('Donation published successfully!');setTimeout(()=>navigate('/dashboard/donor'),800)}
    catch(err){setError(err.response?.data?.message||'Could not publish donation')}
  };
  return <DashShell><div className="page-title"><div><span>Donor workspace</span><h1>Add a donation</h1></div></div><form className="panel form-grid" onSubmit={submit}>
    {error&&<div className="error span2">{error}</div>}{success&&<div className="success span2">{success}</div>}
    <label>Food name<input required value={form.foodName} onChange={e=>setForm({...form,foodName:e.target.value})}/></label>
    <label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}><option>Cooked Meal</option><option>Bakery</option><option>Vegetables</option><option>Fruit</option><option>Packaged</option><option>Other</option></select></label>
    <label className="span2">Description<textarea required value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label>
    <label>Quantity<input type="number" min="0.1" step="0.1" required value={form.quantity} onChange={e=>setForm({...form,quantity:e.target.value})}/></label>
    <label>Unit<select value={form.unit} onChange={e=>setForm({...form,unit:e.target.value})}><option>kg</option><option>plates</option><option>packets</option></select></label>
    <label>Preparation date &amp; time<input type="datetime-local" step="60" max={currentDateTime} required value={form.preparationTime} onInvalid={handleInvalidDate} onChange={e=>{setError('');setForm({...form,preparationTime:e.target.value})}}/><small className="date-hint">Choose a complete date and time. It cannot be in the future.</small></label>
    <label>Expiry date &amp; time<input type="datetime-local" step="60" min={currentDateTime} required value={form.expiryTime} onInvalid={handleInvalidDate} onChange={e=>{setError('');setForm({...form,expiryTime:e.target.value})}}/><small className="date-hint">Choose a future date and time, after preparation.</small></label>
    <label className="span2">Pickup address<input required value={form.pickupAddress} onChange={e=>setForm({...form,pickupAddress:e.target.value})}/></label>
    <label>Latitude<input type="number" step="any" value={form.latitude} onChange={e=>setForm({...form,latitude:e.target.value})}/></label>
    <label>Longitude<input type="number" step="any" value={form.longitude} onChange={e=>setForm({...form,longitude:e.target.value})}/></label>
    <label className="span2">Food image<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setForm({...form,image:e.target.files[0]})}/></label>
    <button className="btn span2">Publish donation</button>
  </form></DashShell>;
}

function NgoDashboard() {
  const [foods,setFoods]=useState([]); const [reservations,setReservations]=useState([]);
  const [search,setSearch]=useState('');
  const [category,setCategory]=useState('');
  useEffect(()=>{api.get('/donations/public').then(({data})=>setFoods(data)).catch(()=>{});api.get('/reservations').then(({data})=>setReservations(data)).catch(()=>{});},[]);
  const reserve=async id=>{try{await api.post('/reservations',{donationId:id});setFoods(old=>old.filter(f=>f._id!==id));const {data}=await api.get('/reservations');setReservations(data)}catch(err){alert(err.response?.data?.message||'Unable to reserve')}};
  const filteredFoods=foods.filter(food=>{
    const matchesText=`${food.foodName} ${food.pickupAddress}`.toLowerCase().includes(search.trim().toLowerCase());
    return matchesText&&(!category||food.category===category);
  });
  return <DashShell><div className="page-title"><div><span>NGO workspace</span><h1>Available food</h1></div></div><StatCards cards={[['Available',foods.length,<Utensils/>],['Reserved',reservations.filter(r=>r.reservationStatus==='RESERVED').length,<HeartHandshake/>],['Completed',reservations.filter(r=>r.reservationStatus==='COMPLETED').length,<PackageCheck/>],['Active volunteers',reservations.filter(r=>r.volunteerId).length,<Bike/>]]}/>
    <section className="panel"><div className="panel-title"><h2>Find a nearby donation</h2><span className="match-count">{filteredFoods.length} available</span></div>
      <div className="food-filters"><label className="search-field"><Search size={17}/><input aria-label="Search food or pickup location" placeholder="Search food or pickup location" value={search} onChange={event=>setSearch(event.target.value)}/></label>
        <select aria-label="Filter by food category" value={category} onChange={event=>setCategory(event.target.value)}><option value="">All categories</option><option>Cooked Meal</option><option>Bakery</option><option>Vegetables</option><option>Fruit</option><option>Packaged</option><option>Other</option></select>
      </div>
      <div className="food-grid dashboard-food">{filteredFoods.map(food=>{
        const hoursLeft=Math.max(0,Math.ceil((new Date(food.expiryTime)-Date.now())/3600000));
        const expiringSoon=hoursLeft<=24;
        return <article className="food-card" key={food._id}><div className="food-image">{food.image?<img src={food.image} alt={food.foodName}/>:<div className="image-placeholder"><Utensils/><span>Photo not provided</span></div>}<span className="category">{food.category}</span><span className={`expiry-label ${expiringSoon?'soon':''}`}>{expiringSoon?'Expiring soon':'Fresh'}</span></div>
          <div className="food-body"><h3>{food.foodName}</h3><p><MapPin size={15}/>{food.pickupAddress}</p><div className="food-meta"><span><b>{food.quantity} {food.unit}</b><small>Available</small></span><span><b>{hoursLeft}h</b><small>Until expiry</small></span></div><button className="btn card-btn" onClick={()=>reserve(food._id)}>Reserve pickup</button></div></article>;
      })}</div>
      {filteredFoods.length===0&&<div className="empty"><Utensils/><h3>{foods.length?'No donations match those filters':'No available donations yet'}</h3><p>{foods.length?'Try another search or category.':'New donations will appear here when someone shares surplus food.'}</p></div>}</section>
  </DashShell>;
}

function VolunteerDashboard() {
  const [reservations,setReservations]=useState([]);const [tasks,setTasks]=useState([]);
  useEffect(()=>{api.get('/reservations').then(({data})=>setReservations(data)).catch(()=>{});api.get('/pickups').then(({data})=>setTasks(data)).catch(()=>{});},[]);
  const accept=async r=>{try{await api.post('/pickups',{reservationId:r._id});const {data}=await api.get('/pickups');setTasks(data)}catch(err){alert(err.response?.data?.message||'Unable to accept')}};
  const advance=async task=>{const order=['PENDING','ACCEPTED','PICKED_UP','DELIVERED','COMPLETED'];const next=order[order.indexOf(task.pickupStatus)+1];if(!next)return;try{await api.put(`/pickups/${task._id}`,{pickupStatus:next});const {data}=await api.get('/pickups');setTasks(data)}catch(err){alert(err.response?.data?.message||'Unable to update')}};
  const available=reservations.filter(r=>r.reservationStatus==='RESERVED');
  return <DashShell><div className="page-title"><div><span>Volunteer workspace</span><h1>Pickup tasks</h1></div></div><StatCards cards={[['Available tasks',available.length,<Bike/>],['Accepted',tasks.filter(t=>t.pickupStatus==='ACCEPTED').length,<HeartHandshake/>],['In delivery',tasks.filter(t=>['PICKED_UP','DELIVERED'].includes(t.pickupStatus)).length,<MapPin/>],['Completed',tasks.filter(t=>t.pickupStatus==='COMPLETED').length,<PackageCheck/>]]}/>
    <section className="panel"><div className="panel-title"><h2>Available pickups</h2></div>{available.length?<div className="task-list">{available.map(r=><article key={r._id}><div className="task-icon"><Bike/></div><div><h3>{r.donationId?.foodName||'Food pickup'}</h3><p><MapPin size={14}/>{r.donationId?.pickupAddress}</p></div><button className="btn" onClick={()=>accept(r)}>Accept task</button></article>)}</div>:<div className="empty"><Bike/><h3>No new pickup tasks</h3><p>Reserved donations will appear here.</p></div>}
    </section><section className="panel"><div className="panel-title"><h2>My tasks</h2></div>{tasks.map(t=><article className="task-row" key={t._id}><div><b>{t.reservationId?.donationId?.foodName||'Pickup task'}</b><small>{t.pickupLocation}</small></div><span className={`status ${t.pickupStatus.toLowerCase()}`}>{t.pickupStatus.replace('_',' ')}</span>{t.pickupStatus!=='COMPLETED'&&<button className="btn outline" onClick={()=>advance(t)}>Update status</button>}</article>)}</section>
  </DashShell>;
}

function AdminDashboard() {
  const [data,setData]=useState(null); const [analytics,setAnalytics]=useState(null);
  useEffect(()=>{api.get('/admin/dashboard').then(({data})=>setData(data)).catch(()=>{});api.get('/admin/analytics').then(({data})=>setAnalytics(data)).catch(()=>{});},[]);
  if(!data)return <DashShell><div className="loading">Loading admin data...</div></DashShell>;
  const s=data.stats;
  const cat=(analytics?.categories||[]).map(x=>({name:x._id||'Other',value:x.count}));
  const colors=['#1f5d3a','#9fc43d','#efb44c','#74a78c','#d99a76'];
  return <DashShell><div className="page-title"><div><span>Administration</span><h1>Platform overview</h1></div></div>
    <StatCards cards={[['Total users',s.users,<ShieldCheck/>],['Donors',s.donors,<HeartHandshake/>],['NGOs',s.ngos,<Utensils/>],['Volunteers',s.volunteers,<Bike/>],['Total donations',s.donations,<PackageCheck/>],['Redistributed',`${s.redistributedQuantity} kg`,<Leaf/>]]}/>
    <div className="chart-grid"><section className="panel chart-panel"><div className="panel-title"><h2>Monthly donations</h2></div><ResponsiveContainer width="100%" height={260}><BarChart data={analytics?.monthly||[]}><XAxis dataKey="_id"/><Tooltip/><Bar dataKey="count" fill="#1f5d3a" radius={[8,8,0,0]}/></BarChart></ResponsiveContainer></section>
    <section className="panel chart-panel"><div className="panel-title"><h2>Food categories</h2></div><ResponsiveContainer width="100%" height={260}><PieChart><Pie data={cat} dataKey="value" nameKey="name" outerRadius={90} label>{cat.map((_,i)=><Cell key={i} fill={colors[i%colors.length]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer></section></div>
    <section className="panel"><div className="panel-title"><h2>Latest platform activity</h2></div><div className="table-wrap"><table><thead><tr><th>Donation</th><th>Donor</th><th>Status</th><th>Quantity</th></tr></thead><tbody>{data.activity.map(d=><tr key={d._id}><td><b>{d.foodName}</b></td><td>{d.donorId?.name||'Unknown'}</td><td><span className={`status ${d.status.toLowerCase()}`}>{d.status}</span></td><td>{d.quantity} {d.unit}</td></tr>)}</tbody></table></div></section>
  </DashShell>;
}

function AdminUsers() {
  const [users,setUsers]=useState([]); useEffect(()=>api.get('/admin/users').then(({data})=>setUsers(data)).catch(()=>{}),[]);
  const toggle=async u=>{const {data}=await api.put(`/admin/users/${u._id}`,{isActive:!u.isActive});setUsers(old=>old.map(x=>x._id===u._id?data:x))};
  return <DashShell><div className="page-title"><div><span>Administration</span><h1>User management</h1></div></div><section className="panel"><div className="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead><tbody>{users.map(u=><tr key={u._id}><td><b>{u.name}</b></td><td>{u.email}</td><td>{u.role}</td><td><span className={`status ${u.isActive?'completed':'cancelled'}`}>{u.isActive?'Active':'Inactive'}</span></td><td><button className="btn outline small" onClick={()=>toggle(u)}>{u.isActive?'Deactivate':'Activate'}</button></td></tr>)}</tbody></table></div></section></DashShell>;
}

function AdminAnalytics() {
  const [data,setData]=useState(null);useEffect(()=>api.get('/admin/analytics').then(({data})=>setData(data)).catch(()=>{}),[]);
  const growth=data?.growth||[]; const monthly=data?.monthly||[];
  return <DashShell><div className="page-title"><div><span>Administration</span><h1>Analytics</h1></div></div><div className="chart-grid"><section className="panel chart-panel"><div className="panel-title"><h2>Food quantities</h2></div><ResponsiveContainer width="100%" height={300}><BarChart data={monthly}><XAxis dataKey="_id"/><Tooltip/><Bar dataKey="quantity" fill="#9fc43d" radius={[8,8,0,0]}/></BarChart></ResponsiveContainer></section><section className="panel chart-panel"><div className="panel-title"><h2>User growth</h2></div><ResponsiveContainer width="100%" height={300}><BarChart data={growth}><XAxis dataKey="_id"/><Tooltip/><Bar dataKey="count" fill="#1f5d3a" radius={[8,8,0,0]}/></BarChart></ResponsiveContainer></section></div></DashShell>;
}

export default function App() {
  return <Routes>
    <Route path="/" element={<Landing/>}/>
    <Route path="/login" element={<AuthPage mode="login"/>}/>
    <Route path="/register" element={<AuthPage mode="register"/>}/>
    <Route path="/dashboard/donor" element={<Protected roles={['DONOR']}><DonorDashboard/></Protected>}/>
    <Route path="/dashboard/donor/new" element={<Protected roles={['DONOR']}><AddDonation/></Protected>}/>
    <Route path="/dashboard/ngo" element={<Protected roles={['NGO']}><NgoDashboard/></Protected>}/>
    <Route path="/dashboard/ngo/find" element={<Protected roles={['NGO']}><NgoDashboard/></Protected>}/>
    <Route path="/dashboard/volunteer" element={<Protected roles={['VOLUNTEER']}><VolunteerDashboard/></Protected>}/>
    <Route path="/dashboard/volunteer/tasks" element={<Protected roles={['VOLUNTEER']}><VolunteerDashboard/></Protected>}/>
    <Route path="/dashboard/admin" element={<Protected roles={['ADMIN']}><AdminDashboard/></Protected>}/>
    <Route path="/dashboard/admin/users" element={<Protected roles={['ADMIN']}><AdminUsers/></Protected>}/>
    <Route path="/dashboard/admin/analytics" element={<Protected roles={['ADMIN']}><AdminAnalytics/></Protected>}/>
    <Route path="*" element={<Navigate to="/" replace/>}/>
  </Routes>;
}
